import { SubtitleBlock } from '../types';

export const CHUNK_DURATION_MS = 4.5 * 60 * 1000; // 4.5 minutes = 270,000ms

// Parse raw SRT string into SubtitleBlock array
export const parseSrt = (srtContent: string): SubtitleBlock[] => {
  // Normalize line endings
  const normalized = srtContent.replace(/\r\n/g, '\n');
  const blocks = normalized.split(/\n\n+/);
  
  const parsedBlocks: SubtitleBlock[] = [];

  blocks.forEach(block => {
    const lines = block.trim().split('\n');
    if (lines.length < 3) return; // invalid block

    const index = parseInt(lines[0], 10);
    const timestamp = lines[1];
    // Join remaining lines as content
    const content = lines.slice(2).join('\n');

    if (!isNaN(index) && timestamp.includes('-->')) {
      parsedBlocks.push({ index, timestamp, content });
    }
  });

  return parsedBlocks;
};

// Convert "00:00:00,000" to milliseconds
export const parseTimestamp = (timestamp: string): number => {
  if (!timestamp) return 0;
  const [time, millis] = timestamp.trim().split(',');
  const [hours, minutes, seconds] = time.split(':').map(Number);
  return hours * 3600000 + minutes * 60000 + seconds * 1000 + (Number(millis) || 0);
};

// Convert milliseconds to "00:00:00,000"
export const formatTimestamp = (ms: number): string => {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  
  const pad = (num: number, size: number) => num.toString().padStart(size, '0');
  return `${pad(hours, 2)}:${pad(minutes, 2)}:${pad(seconds, 2)},${pad(millis, 3)}`;
};

// Helper to format start-end time for display (e.g. "4:30 - 9:00")
export const formatTimeRange = (chunkIndex: number, durationMs: number): string => {
  const startMs = chunkIndex * durationMs;
  const endMs = (chunkIndex + 1) * durationMs;
  
  const format = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };
  
  return `${format(startMs)} - ${format(endMs)}`;
};

// Generate SRT string content
export const generateSrtFileContent = (subtitles: SubtitleBlock[]) => {
  return subtitles.map(s => `${s.index}\n${s.timestamp}\n${s.content}\n`).join('\n');
};

// Logic to split subtitles into buckets based on duration
export const splitSubtitlesIntoChunks = (subtitles: SubtitleBlock[], chunkDuration: number = CHUNK_DURATION_MS): SubtitleBlock[][] => {
  const chunks: SubtitleBlock[][] = [];

  subtitles.forEach(sub => {
    const [startStr] = sub.timestamp.split(' --> ');
    const startMs = parseTimestamp(startStr);
    
    // Determine which chunk this subtitle starts in
    const chunkIndex = Math.floor(startMs / chunkDuration);
    
    // Initialize chunk array if it doesn't exist
    if (!chunks[chunkIndex]) {
      chunks[chunkIndex] = [];
    }

    chunks[chunkIndex].push(sub);
  });

  // Ensure no empty slots in array
  const compactChunks: SubtitleBlock[][] = [];
  for (let i = 0; i < chunks.length; i++) {
    if (chunks[i]) {
       compactChunks.push(chunks[i]);
    } else {
       // Create empty placeholder if a time slot is missing completely (rare)
       compactChunks.push([]);
    }
  }
  
  return compactChunks;
};