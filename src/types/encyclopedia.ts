export interface VolumeMeta {
  id: 'nature' | 'science' | 'society' | 'culture';
  title: string;
  subtitle: string;
  accent: string;
  accentBg: string;
  tocFile: string;
  status: 'active' | 'coming';
  plannedEntries: number;
}

export interface VolumesManifest {
  volumes: VolumeMeta[];
}

export interface TocEntry {
  id: string;
  title: string;
  summary: string;
  tags?: string[];
  hasScienceUpdate?: boolean;
  status: 'ready' | 'planned';
  articleFile?: string;
  bookPage?: number;
}

export interface TocSubcategory {
  id: string;
  title: string;
  entries: TocEntry[];
}

export interface TocCategory {
  id: string;
  title: string;
  subtitle?: string;
  icon?: string;
  subcategories: TocSubcategory[];
}

export interface VolumeToc {
  volumeId: string;
  volumeTitle: string;
  sourceBook?: string;
  categories: TocCategory[];
}

export interface ImageCallout {
  x: number;      // 0..100 percentage on image
  y: number;      // 0..100 percentage on image
  lx: number;     // 0..100 label pill center X
  ly: number;     // 0..100 label pill center Y
  label: string;  // Crisp Chinese label rendered by frontend
}

export interface ArticleImage {
  src: string;           // e.g. "images/nature/env-01.webp"
  alt: string;
  caption?: string;
  callouts?: ImageCallout[];
}

export interface ArticleSection {
  id: string;
  heading: string;
  paragraphs: string[];
  audio?: string;
  image?: ArticleImage;
}

export interface ScienceUpdateItem {
  topic: string;
  era90s: string;
  today: string;
  year?: string;
  audio?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  audio?: string;
}

export interface ArticleData {
  id: string;
  volumeId: string;
  categoryId: string;
  title: string;
  subtitle?: string;
  tags?: string[];
  readMinutes?: number;
  illustration?: string;
  heroImage?: ArticleImage;
  heroIllustration?: string;
  heroCaption?: string;
  sections: ArticleSection[];
  scienceUpdates?: ScienceUpdateItem[];
  didYouKnow?: string[];
  quiz?: QuizQuestion[];
  relatedIds?: string[];
}

export interface LabClassifyStage {
  id: string;
  type: 'classify';
  title: string;
  instruction: string;
  audio?: string;
  buckets: Array<{ id: string; label: string; hint?: string }>;
  items: Array<{
    id: string;
    label: string;
    image?: string;
    bucketId: string;
    fact: string;
  }>;
  successText: string;
  successAudio?: string;
  wrongHint: string;
  wrongAudio?: string;
}

export interface LabSequenceStage {
  id: string;
  type: 'sequence';
  title: string;
  instruction: string;
  audio?: string;
  steps: Array<{ id: string; label: string; image?: string; note?: string }>;
  successText: string;
  successAudio?: string;
  wrongHint: string;
  wrongAudio?: string;
}

export interface LabSliderStage {
  id: string;
  type: 'slider';
  title: string;
  instruction: string;
  audio?: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  tiers: Array<{ label: string; ratio: number; color: string; image?: string }>;
  conclusion: string;
  conclusionAudio?: string;
}

export type UnitLabStage = LabClassifyStage | LabSequenceStage | LabSliderStage;

export interface UnitLabData {
  id: string;
  subcategoryId: string;
  title: string;
  subtitle: string;
  badgeName: string;
  stages: UnitLabStage[];
  victoryText: string;
  victoryAudio?: string;
}
