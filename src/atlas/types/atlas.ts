import type { SceneIR, ThemeSpec, ThermoTable } from 'fastthermodynamics/types';

export type ApiScope = 'public' | 'internal';

export interface ModuleDependency {
  name: string;
  purpose: string;
}

export interface ApiDependency {
  name: string;
  targetId?: string;
  note: string;
}

export interface ApiParameter {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

export interface JsApiItem {
  id: string;
  groupId: string;
  name: string;
  title: string;
  kind: 'function' | 'class' | 'const' | 'type' | 'driver';
  subpath: string;
  summary: string;
  definition: string;
  modules: ModuleDependency[];
  relatedApis: ApiDependency[];
  syntax: {
    signature: string;
    parameters: ApiParameter[];
    returnType?: string;
  };
  exampleCode: string;
  exampleCaption?: string;
}

export interface JsGroup {
  id: string;
  name: string;
  description: string;
  items: JsApiItem[];
}

export interface JsMajorGroup {
  id: string;
  scope: ApiScope;
  name: string;
  description: string;
  groups: JsGroup[];
}

export interface JsLibrary {
  id: string;
  name: string;
  packageName: string;
  version: string;
  description: string;
  majorGroups: JsMajorGroup[];
  itemCount?: number;
  groupCount?: number;
}

export interface MetricEntry {
  label: string;
  value: string;
  unit?: string;
  note?: string;
}

export interface SwatchThemePreview {
  theme: ThemeSpec;
  contrast: number;
  wcagAA: boolean;
}

export interface MweExecutionResult {
  ok: boolean;
  durationMs: number;
  svg?: string;
  scene?: SceneIR;
  metrics?: MetricEntry[];
  table?: ThermoTable;
  swatches?: SwatchThemePreview[];
  json: string;
  logs: string[];
  error?: string;
}

export interface BatchTestEntry {
  itemId: string;
  name: string;
  subpath: string;
  ok: boolean;
  durationMs: number;
  error?: string;
}

export interface BatchTestReport {
  running: boolean;
  total: number;
  completed: number;
  passed: number;
  failed: number;
  totalDurationMs: number;
  entries: BatchTestEntry[];
}
