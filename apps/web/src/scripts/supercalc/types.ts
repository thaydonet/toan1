export interface SolutionStep {
  title: string;
  explanation?: string;
  latex?: string;
}

export interface ComputeResult {
  value: string;
  latex?: string;
  detail?: string;
  fullHtml?: string;
  steps?: SolutionStep[];
  interpretedAs?: string;
  aiSource?: 'rule' | 'llm' | 'ocr';
  extractedText?: string;
  aiNote?: string;
  error?: boolean;
}

export type ViewMode = 'answer-first' | 'steps-first';
