import { VERSION } from 'fastthermodynamics';
import type { JsLibrary } from '../../types/atlas';
import { PILLAR_1_CONFIG, PILLAR_2_DATA, PILLAR_3_COMPUTE } from './fastthermodynamicsPillars1to3';
import { PILLAR_4_THEMES, PILLAR_5_GRAPHICS, PILLAR_6_ERRORS, PILLAR_7_TYPES } from './fastthermodynamicsPillars4to7';

const majorGroups = [
  PILLAR_1_CONFIG,
  PILLAR_2_DATA,
  PILLAR_3_COMPUTE,
  PILLAR_4_THEMES,
  PILLAR_5_GRAPHICS,
  PILLAR_6_ERRORS,
  PILLAR_7_TYPES,
];

const groupCount = majorGroups.reduce((acc, mg) => acc + mg.groups.length, 0);
const itemCount = majorGroups.reduce(
  (acc, mg) => acc + mg.groups.reduce((gAcc, g) => gAcc + g.items.length, 0),
  0,
);

export const FASTTHERMODYNAMICS_LIBRARY: JsLibrary = {
  id: 'fastthermodynamics',
  name: 'FastThermodynamics',
  packageName: 'fastthermodynamics',
  version: VERSION,
  description:
    'Thư viện tính toán thuần (pure functional, deterministic, zero dependencies) và dựng hình SceneIR đa lớp cho Nhiệt học, Nhiệt động lực học và Chất khí chương trình THPT / Đại học đại cương / Bồi dưỡng HSG Vật lý.',
  majorGroups,
  groupCount,
  itemCount,
};
