export interface SubtitleBlock {
  index: number;
  timestamp: string; // Format: 00:00:00,000 --> 00:00:05,000
  content: string;
}

export interface VideoSegment {
  id: number;
  title: string;
  hook: string;
  startTime: string;
  endTime: string;
  summary: string;
}

export interface TranslationResult {
  translatedSubtitles: SubtitleBlock[];
  segments: VideoSegment[];
}

export enum AppState {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}