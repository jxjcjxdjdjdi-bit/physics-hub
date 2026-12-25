export type SectionId =
  | 'mechanics'
  | 'molecular'
  | 'electro'
  | 'waves_optics'
  | 'quantum_relativity';

export interface SectionMeta {
  id: SectionId;
  shortLabel: string;
  label: string;
  order: number;
}

export type MathTrickKind =
  | 'combination'
  | 'elimination'
  | 'inversion'
  | 'scaling'
  | 'geometry';

export interface MathTrick {
  kind: MathTrickKind;
  summary: string;
  derivation: string;
}

export interface TemplateDecoration {
  testId: string;
  qNum: number;
  decoration: string;
  note?: string;
}

export interface PhysicsTemplate {
  id: string;
  title: string;
  section: SectionId;
  topicIds: string[];
  refFormulas: string[];
  mathTrick: MathTrick | null;
  steps: string[];
  decorations: TemplateDecoration[];
}

export interface ExamTest {
  id: string;
  year: number;
  examType: 'NMT' | 'ZNO';
  session: string;
  title: string;
  shortTitle: string;
  testNumber: number;
  totalQuestions: number;
  pages: number;
}

export interface ProgramTopic {
  id: string;
  section: SectionId;
  subblock: string;
  title: string;
  requirements: string;
  expectedNote?: string;
  blindSpot?: boolean;
  blindSpotReason?: string;
}

export interface TemplateTrainerStats {
  attempts: number;
  correct: number;
  lastAnsweredAt: string;
}

export interface TrainerProgress {
  score: number;
  streak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  solvedTaskIds: string[];
  templateStats: Record<string, TemplateTrainerStats>;
  variantAnswers?: Record<string, Record<string, number>>;
  updatedAt: string;
}

export interface ProgressState {
  version: 1;
  completedTestIds: string[];
  learnedTemplateIds: string[];
  updatedAt: string;
  trainer?: TrainerProgress;
}

export interface TrainerTask {
  id: string;
  tplId: string;
  q: string;
  opts: string[];
  ans: number;
  exp: string;
  testId?: string;
  qNum?: number;
  img?: string;
  imgExp?: string;
}

export type TrainerFocusMode =
  | 'smart_gaps'
  | 'low_accuracy'
  | 'diagrams'
  | 'all'
  | 'template'
  | 'variant';

export interface TemplateFilterState {
  query: string;
  section: 'all' | SectionId;
  status: 'all' | 'learned' | 'unlearned' | 'covered' | 'uncovered';
  algebra: 'all' | 'trick' | 'direct';
}

export interface GreedyStep {
  step: number;
  testId: string;
  shortTitle: string;
  title: string;
  examType: 'NMT' | 'ZNO';
  year: number;
  newTemplateIds: string[];
  newCount: number;
  cumulativeCovered: number;
  totalTemplates: number;
  coveragePct: number;
}

export interface GreedyRecommendation {
  test: ExamTest;
  newTemplateIds: string[];
  newCount: number;
  totalInTest: number;
  trickCountInNew: number;
  projectedCoveragePct: number;
}

export interface SaturationForecast {
  baselineCovered: number;
  totalTemplates: number;
  testsToSaturation: number;
  alreadySaturated: boolean;
  steps: GreedyStep[];
}

export interface ProgramAuditItem {
  topic: ProgramTopic;
  templateIds: string[];
  learnedCount: number;
  appearanceCount: number;
  status: 'covered' | 'partial' | 'blind_spot';
}

export interface HibernationRecord {
  templateId: string;
  title: string;
  section: SectionId;
  gapYears: number;
  fromYear: number;
  toYear: number;
  fromDecoration: string;
  toDecoration: string;
  totalAppearances: number;
}

export interface MaskingLeader {
  templateId: string;
  title: string;
  section: SectionId;
  uniqueDecorationsCount: number;
  totalAppearances: number;
  sampleDecorations: string[];
}

export interface ArchiveGhostInstance {
  templateId: string;
  title: string;
  section: SectionId;
  testId: string;
  testShortTitle: string;
  year: number;
  qNum: number;
  prevYear: number;
  gapYears: number;
  decoration: string;
}

export interface ArchiveGhostsSummary {
  nmtTestsCount: number;
  totalGhostTasks: number;
  avgPerTest: number;
  testsWithGhostsCount: number;
  maxGapYears: number;
  instances: ArchiveGhostInstance[];
  perTestBreakdown: {
    testId: string;
    shortTitle: string;
    year: number;
    ghostCount: number;
  }[];
}

export interface YearSectionBreakdown {
  year: number;
  examType: 'NMT' | 'ZNO';
  testsCount: number;
  totalTasks: number;
  counts: Record<SectionId, number>;
  shares: Record<SectionId, number>;
}

export interface NmtSlotTemplateStat {
  templateId: string;
  title: string;
  section: SectionId;
  count: number;
  examples: string[];
}

export interface NmtPositionRow {
  qNum: number;
  isHardSlot: boolean;
  totalAppearances: number;
  dominantSection: SectionId | null;
  sectionCounts: Record<SectionId, number>;
  templates: NmtSlotTemplateStat[];
}

export interface TrendsAnalytics {
  longestHibernation: HibernationRecord | null;
  topHibernations: HibernationRecord[];
  maskingKing: MaskingLeader | null;
  topMasking: MaskingLeader[];
  archiveGhosts: ArchiveGhostsSummary;
  yearEvolution: YearSectionBreakdown[];
  nmtMatrix: NmtPositionRow[];
  nmtExtraPositions: NmtPositionRow[];
}
