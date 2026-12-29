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
  sections: ArticleSection[];
  scienceUpdates?: ScienceUpdateItem[];
  didYouKnow?: string[];
  quiz?: QuizQuestion[];
  relatedIds?: string[];
}
