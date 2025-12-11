import { GoogleGenAI, Type, Schema } from "@google/genai";
import { TranslationResult, SubtitleBlock, VideoSegment } from "../types";
import { SYSTEM_PROMPT } from "../constants";
import { parseSrt, splitSubtitlesIntoChunks, generateSrtFileContent, CHUNK_DURATION_MS, formatTimestamp, parseTimestamp } from "../utils/srtUtils";

// Define schema for a single chunk response
const chunkResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "A catchy, viral title for this specific video segment." },
    hook: { type: Type.STRING, description: "A short, engaging summary/hook for this segment." },
    translatedSubtitles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          index: { type: Type.INTEGER },
          timestamp: { type: Type.STRING, description: "Must match original timestamp exactly." },
          content: { type: Type.STRING, description: "The translated/remade content." }
        },
        required: ["index", "timestamp", "content"]
      }
    }
  },
  required: ["title", "hook", "translatedSubtitles"]
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const translateAndSegmentSrt = async (srtContent: string, userApiKey: string, onProgress?: (msg: string) => void): Promise<TranslationResult> => {
  // Prioritize user key, fallback to env key
  const apiKey = userApiKey.trim() || process.env.API_KEY;

  if (!apiKey) {
    throw new Error("API Key is missing. Please enter your API Key or set process.env.API_KEY.");
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });

  try {
    // 1. Parse raw SRT into objects
    const allSubtitles = parseSrt(srtContent);
    if (allSubtitles.length === 0) throw new Error("Could not parse SRT file. Check format.");

    // 2. Split into chunks to handle context and logic better
    const chunks = splitSubtitlesIntoChunks(allSubtitles, CHUNK_DURATION_MS);

    // 3. Process chunks SEQUENTIALLY
    const results = [];
    
    for (let i = 0; i < chunks.length; i++) {
      const chunkSubs = chunks[i];
      if (chunkSubs.length === 0) {
        results.push(null);
        continue;
      }

      const chunkSrtText = generateSrtFileContent(chunkSubs);
      let attempts = 0;
      let success = false;
      let jsonResult = null;
      let lastError: any = null;

      // Retry logic
      // Increase retries to 5 for stubborn rate limits
      while (attempts < 5 && !success) {
        if (onProgress) {
          if (attempts > 0) {
            onProgress(`Part ${i + 1}/${chunks.length}: Retrying (Attempt ${attempts + 1})...`);
          } else {
            onProgress(`Processing part ${i + 1} of ${chunks.length}...`);
          }
        }

        try {
          // Delay strategy:
          // Free tier allows ~15 RPM (1 request every 4 seconds).
          // We set 6 seconds to be safe and avoid 429s.
          if (i > 0 && attempts === 0) {
            if (onProgress) onProgress(`API Cooldown: Waiting 6s before Part ${i + 1}...`);
            await delay(6000); 
          } else if (attempts > 0) {
            // Exponential backoff for retries: 10s, 20s, 30s...
            const waitTime = 10000 * attempts; 
            if (onProgress) onProgress(`Rate limit cooldown: Waiting ${waitTime/1000}s...`);
            await delay(waitTime);
          }

          const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [
              {
                role: "user",
                parts: [
                  { text: `Đây là phần thứ ${i + 1} của video. Hãy dịch và đặt tiêu đề cho phần này:` },
                  { text: chunkSrtText }
                ]
              }
            ],
            config: {
              systemInstruction: SYSTEM_PROMPT,
              responseMimeType: "application/json",
              responseSchema: chunkResponseSchema,
              temperature: 0.4,
            }
          });

          if (response.text) {
             jsonResult = JSON.parse(response.text);
             success = true;
          } else {
             throw new Error("Empty response text received from API");
          }

        } catch (error: any) {
          lastError = error;
          console.warn(`Attempt ${attempts + 1} failed for chunk ${i + 1}:`, error);
          
          const isRateLimit = error.message?.includes('429') || error.status === 429 || error.code === 429 || error.message?.includes('RESOURCE_EXHAUSTED');
          
          if (isRateLimit) {
             // Just continue loop, delay will handle it
          }
          
          attempts++;
        }
      }

      if (success && jsonResult) {
        results.push({
            ...jsonResult,
            chunkIndex: i,
            originalSubs: chunkSubs
        });
      } else {
        const errorMsg = lastError?.message || JSON.stringify(lastError) || "Unknown error";
        throw new Error(`Failed to process Part ${i + 1} after 5 attempts. Error: ${errorMsg}`);
      }
    }

    // 4. Aggregate results
    let finalSubtitles: SubtitleBlock[] = [];
    let segments: VideoSegment[] = [];

    results.forEach((res, index) => {
      if (!res) return;

      finalSubtitles = [...finalSubtitles, ...res.translatedSubtitles];

      if (res.originalSubs.length > 0) {
        const firstSub = res.originalSubs[0];
        const lastSub = res.originalSubs[res.originalSubs.length - 1];
        
        segments.push({
          id: index + 1,
          title: res.title || `Part ${index + 1}`,
          hook: res.hook || "No summary available",
          startTime: firstSub.timestamp.split(' --> ')[0],
          endTime: lastSub.timestamp.split(' --> ')[1],
          summary: res.hook 
        });
      }
    });

    return {
      translatedSubtitles: finalSubtitles,
      segments: segments
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};