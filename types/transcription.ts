export interface TranscriptionSegment {
  id: number;
  seek: number;
  start: number;
  end: number;
  text: string;
  tokens: number[];
  temperature: number;
  avg_logprob: number;
  compression_ratio: number;
  no_speech_prob: number;
}

export interface SegmentGroup {
  startTime: number;
  endTime: number;
  text: string;
  segments: TranscriptionSegment[];
}

export interface TranscriptionResponse {
  segments: TranscriptionSegment[];
  fullText: string;
}
