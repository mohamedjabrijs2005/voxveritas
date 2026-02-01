
export enum DetectionResult {
  AI_GENERATED = 'AI_GENERATED',
  HUMAN = 'HUMAN',
  UNKNOWN = 'UNKNOWN'
}

export interface ForensicResult {
  result: DetectionResult;
  confidence_score: number;
  language_detected: string;
  dialect_analysis: {
    detected_dialect: string;
    authenticity_score: number;
    linguistic_notes: string;
  };
  biological_markers: 'Present' | 'Absent';
  liveness_audit: {
    status: 'Live' | 'Replayed' | 'Synthetic';
    score: number;
    room_impulse_response: string;
  };
  tamper_detection: {
    is_tampered: boolean;
    masking_method: string;
    integrity_score: number;
  };
  technical_reasoning: string;
  timestamp: number;
  fileName: string;
  userId?: string;
}

export interface HistoryItem extends ForensicResult {
  id: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  apiKey: string;
  joinedAt: number;
}

export interface UserStats {
  totalScans: number;
  aiDetected: number;
  humanVerified: number;
  avgConfidence: number;
}
