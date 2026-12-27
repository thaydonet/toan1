export interface SolutionStep {
  title: string;
  explanation?: string;
  latex?: string;
}

export interface VariationPoint {
  x: number;
  label: string;
  isDiscontinuity: boolean;
  y?: number;
}

export interface VariationInterval {
  sign: '+' | '-' | '0';
  trend: 'up' | 'down' | 'flat';
}

export interface GraphFunctionSpec {
  kind: 'function';
  expr: string;
  varName: string;
  asymptotes?: {
    vertical: number[];
    horizontal?: number;
    slant?: { m: number; b: number; label: string };
  };
  extrema?: Array<{ x: number; y: number; kind: 'max' | 'min' }>;
  xIntercepts?: number[];
  yIntercept?: number | null;
  variationTable?: {
    points: VariationPoint[];
    intervals: VariationInterval[];
  };
}

export interface GeometryVisualSpec {
  kind: 'geometry';
  dim: 2 | 3;
  points: Array<{ label: string; coords: number[]; color?: string }>;
  vectors: Array<{ label: string; from: number[]; to: number[]; color?: string }>;
  segments?: Array<{ from: number[]; to: number[]; dashed?: boolean; label?: string }>;
}

export type ResultVisual = GraphFunctionSpec | GeometryVisualSpec;

export interface ComputeResult {
  value: string;
  latex?: string;
  detail?: string;
  fullHtml?: string;
  steps?: SolutionStep[];
  visual?: ResultVisual;
  interpretedAs?: string;
  aiSource?: 'rule' | 'llm' | 'ocr';
  extractedText?: string;
  aiNote?: string;
  error?: boolean;
}

export type ViewMode = 'answer-first' | 'steps-first' | 'hints-only';

export interface ProgressiveHint {
  level: 1 | 2 | 3;
  title: string;
  text: string;
  latex?: string;
}

export interface TutorMessage {
  role: 'user' | 'tutor';
  text: string;
  guidingQuestion?: string;
}

export interface TutorQuotaInfo {
  dailyLimit: number;
  dailyRemaining: number;
  isAuthenticated: boolean;
  usingPersonalKey?: boolean;
}
