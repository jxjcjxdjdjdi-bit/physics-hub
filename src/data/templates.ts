import type { PhysicsTemplate } from '../types/physics';
import { MECH_MOL_TEMPLATES } from './templates_mech_mol';
import { ELECTRO_TEMPLATES } from './templates_electro';
import { WAVES_QUANTUM_TEMPLATES } from './templates_waves_quantum';

export const PHYSICS_TEMPLATES: PhysicsTemplate[] = [
  ...MECH_MOL_TEMPLATES,
  ...ELECTRO_TEMPLATES,
  ...WAVES_QUANTUM_TEMPLATES,
];

export const TEMPLATE_MAP = Object.fromEntries(
  PHYSICS_TEMPLATES.map((t) => [t.id, t]),
) as Record<string, PhysicsTemplate>;
