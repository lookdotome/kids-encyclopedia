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
  x: number;
  y: number;
  lx: number;
  ly: number;
  label: string;
}

export interface ArticleImage {
  src: string;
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
  sections: ArticleSection[];
  scienceUpdates?: ScienceUpdateItem[];
  didYouKnow?: string[] | string;
  quiz?: QuizQuestion[];
  relatedIds?: string[];
}

export interface UnitLabClassifyRound {
  id: string;
  type: 'classify';
  title: string;
  instruction: string;
  instructionAudio?: string;
  buckets: Array<{ id: string; label: string; hint?: string; color?: string }>;
  items: Array<{
    id: string;
    label: string;
    bucketId: string;
    correctText: string;
    wrongHint: string;
  }>;
  successText: string;
  successAudio?: string;
}

export interface UnitLabOrderRound {
  id: string;
  type: 'order';
  title: string;
  instruction: string;
  instructionAudio?: string;
  directionLabel?: string;
  correctOrder: string[];
  items: Array<{ id: string; label: string }>;
  wrongText: string;
  wrongAudio?: string;
  successText: string;
  successAudio?: string;
}

export type UnitLabRound = UnitLabClassifyRound | UnitLabOrderRound;

export interface UnitLabData {
  id: string;
  volumeId: string;
  categoryId: string;
  title: string;
  subtitle: string;
  introText?: string;
  introAudio?: string;
  badge: {
    id: string;
    title: string;
    icon?: string;
    congratsText: string;
    congratsAudio?: string;
  };
  rounds: UnitLabRound[];
}
