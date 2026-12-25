import rawDatabase from '../data/database.json' with { type: 'json' };
import type {
  ExamTest,
  PhysicsTemplate,
  ProgramTopic,
  SectionId,
  SectionMeta,
} from '../types/physics';

export interface PhysicsDatabase {
  sections: SectionMeta[];
  topics: ProgramTopic[];
  tests: ExamTest[];
  templates: PhysicsTemplate[];
}

const DATABASE = rawDatabase as PhysicsDatabase;

export const SECTIONS: SectionMeta[] = DATABASE.sections;
export const PROGRAM_TOPICS: ProgramTopic[] = DATABASE.topics;
export const EXAM_TESTS: ExamTest[] = DATABASE.tests;
export const PHYSICS_TEMPLATES: PhysicsTemplate[] = DATABASE.templates;

export const SECTION_MAP = Object.fromEntries(
  SECTIONS.map((s) => [s.id, s]),
) as Record<SectionId, SectionMeta>;

export const TOPIC_MAP = Object.fromEntries(
  PROGRAM_TOPICS.map((t) => [t.id, t]),
) as Record<string, ProgramTopic>;

export const TEST_MAP = Object.fromEntries(
  EXAM_TESTS.map((t) => [t.id, t]),
) as Record<string, ExamTest>;

export const TEMPLATE_MAP = Object.fromEntries(
  PHYSICS_TEMPLATES.map((t) => [t.id, t]),
) as Record<string, PhysicsTemplate>;
