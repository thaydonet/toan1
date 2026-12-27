export type DiscoveryFormat = 'visual' | 'video' | 'lab' | 'game';

export interface VisualHotspot {
  id: string;
  xPct: number;
  yPct: number;
  label: string;
  detail: string;
}
export interface VisualIllustrationItem {
  id: string;
  slug: string;
  grade: number;
  chapterTitle: string;
  title: string;
  summary: string;
  format: 'svg-interactive' | 'infographic' | 'diagram-card' | 'poster';
  assetUrl?: string;
  svgPreset?: string;
  svgParams?: Record<string, unknown>;
  width: number;
  height: number;
  hotspots: VisualHotspot[];
  downloadable: boolean;
  alt: string;
  tags: string[];
  relatedLessonSlug?: string;
  relatedLabSlug?: string;
}
export interface VideoChapterMark {
  timeSec: number;
  label: string;
}
export interface VideoCheckpointQuestion {
  id: string;
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
}
export interface DiscoveryVideoItem {
  id: string;
  slug: string;
  grade: number;
  chapterTitle: string;
  title: string;
  summary: string;
  durationSeconds: number;
  provider: 'youtube-nocookie' | 'r2-mp4' | 'cloudflare-stream';
  sourceId: string;
  posterUrl: string;
  captionsUrl?: string;
  chapters: VideoChapterMark[];
  keyTakeaways: string[];
  checkpoints: VideoCheckpointQuestion[];
  tags: string[];
  relatedLessonSlug?: string;
  relatedLabSlug?: string;
}
export interface DiscoveryGameItem {
  id: string;
  grade: number;
  chapterTitle: string;
  title: string;
  summary: string;
  kind: 'mini-lab-game' | 'edu-game' | 'play-experience' | 'board-game';
  href: string;
  difficulty: 'Dễ' | 'Trung bình' | 'Thử thách';
  estimatedMinutes: number;
  thumbnail: string;
  skills: string[];
  rewardStars: number;
}
export interface GradeDiscoveryCatalog {
  version: number;
  grade: number;
  levelId: 'tieu-hoc' | 'thcs' | 'thpt';
  headline: string;
  description: string;
  chapters: string[];
  visuals: VisualIllustrationItem[];
  videos: DiscoveryVideoItem[];
  labIds: string[];
  labChapters?: Record<string, string>;
  games: DiscoveryGameItem[];
}
