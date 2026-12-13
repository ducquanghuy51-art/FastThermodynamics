import { FastThermodynamicsError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import type {
  CycleSolutionResult,
  EncodedEnvelope,
  GasState,
  TableColumn,
  ThermoTable,
} from '../types/index.js';

function replacer(_key: string, value: unknown): unknown {
  if (typeof value === 'bigint') {
    return { __type: 'bigint', value: value.toString() };
  }
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return { __type: 'special-number', value: 'NaN' };
    if (value === Number.POSITIVE_INFINITY) return { __type: 'special-number', value: 'Infinity' };
    if (value === Number.NEGATIVE_INFINITY) return { __type: 'special-number', value: '-Infinity' };
  }
  return value;
}

function reviver(_key: string, value: unknown): unknown {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>;
    if (rec.__type === 'bigint' && typeof rec.value === 'string') {
      return BigInt(rec.value);
    }
    if (rec.__type === 'special-number' && typeof rec.value === 'string') {
      if (rec.value === 'NaN') return Number.NaN;
      if (rec.value === 'Infinity') return Number.POSITIVE_INFINITY;
      if (rec.value === '-Infinity') return Number.NEGATIVE_INFINITY;
    }
  }
  return value;
}

/**
 * Serialize any value into a schema-versioned fastthermodynamics JSON envelope.
 * Preserves BigInt, NaN, Infinity, and -Infinity losslessly.
 */
export function encodeJson<T>(target: T, pretty = 2): string {
  const envelope: EncodedEnvelope<T> = {
    schemaVersion: '2.0',
    package: 'fastthermodynamics',
    data: target,
  };
  return JSON.stringify(envelope, replacer, pretty);
}

/**
 * Decode a schema-versioned fastthermodynamics JSON envelope back to frozen data.
 */
export function decodeJson<T = unknown>(json: string): T {
  if (typeof json !== 'string' || !json.trim()) {
    throw new FastThermodynamicsError('PARSE_ERROR', 'decodeJson', 'Expected a non-empty JSON string.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json, reviver);
  } catch (err) {
    throw new FastThermodynamicsError(
      'PARSE_ERROR',
      'decodeJson',
      `Malformed JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new FastThermodynamicsError('PARSE_ERROR', 'decodeJson', 'Envelope must be a JSON object.');
  }
  const env = parsed as Record<string, unknown>;
  if (env.schemaVersion !== '2.0' || env.package !== 'fastthermodynamics' || !('data' in env)) {
    throw new FastThermodynamicsError(
      'PARSE_ERROR',
      'decodeJson',
      'Invalid fastthermodynamics v2.0 serialization envelope.',
      { schemaVersion: env.schemaVersion, package: env.package },
    );
  }
  return deepFreeze(env.data as T);
}

/**
 * Build a generic immutable ThermoTable from columns and rows.
 */
export function toTable(
  title: string,
  columns: readonly TableColumn[],
  rows: readonly Readonly<Record<string, string | number | boolean | null>>[],
): ThermoTable {
  return deepFreeze({
    kind: 'ThermoTable' as const,
    title,
    columns: [...columns],
    rows: rows.map((r) => ({ ...r })),
  });
}

/**
 * Export a ThermoTable to RFC-4180 CSV string.
 */
export function toCsv(table: ThermoTable): string {
  if (!table || table.kind !== 'ThermoTable') {
    throw new FastThermodynamicsError('WRONG_KIND', 'toCsv', 'Expected a ThermoTable.');
  }
  const escapeCell = (val: unknown): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = table.columns
    .map((c) => escapeCell(c.unit ? `${c.label} (${c.unit})` : c.label))
    .join(',');
  const lines = table.rows.map((row) =>
    table.columns.map((c) => escapeCell(row[c.key])).join(','),
  );
  return [header, ...lines].join('\n');
}

/**
 * Format an array of GasState entities into a structured ThermoTable.
 */
export function formatStateTable(
  states: readonly GasState[],
  title = 'Bảng thông số trạng thái khí lý tưởng',
): ThermoTable {
  return toTable(
    title,
    [
      { key: 'state', label: 'Trạng thái', align: 'left' },
      { key: 'p_kPa', label: 'Áp suất p', unit: 'kPa', align: 'right' },
      { key: 'V_L', label: 'Thể tích V', unit: 'L', align: 'right' },
      { key: 'T_K', label: 'Nhiệt độ T', unit: 'K', align: 'right' },
      { key: 'n_mol', label: 'Số mol n', unit: 'mol', align: 'right' },
      { key: 'i', label: 'Bậc tự do i', align: 'right' },
    ],
    states.map((s, idx) => ({
      state: s.label ? `(${s.label}) ${s.id}` : `(${idx + 1}) ${s.id}`,
      p_kPa: Number((s.p / 1000).toFixed(3)),
      V_L: Number((s.V * 1000).toFixed(3)),
      T_K: Number(s.T.toFixed(2)),
      n_mol: Number(s.n.toFixed(4)),
      i: s.i,
    })),
  );
}

/**
 * Format a CycleSolutionResult into a step-by-step energy balance table (ΔU, W, Q, ΔS).
 */
export function formatCycleTable(solution: CycleSolutionResult): ThermoTable {
  const rows: Record<string, string | number | boolean | null>[] = solution.steps.map((st, idx) => ({
    step: st.process.label ?? `${idx + 1}→${idx + 2}`,
    type: st.process.processType,
    deltaU_kJ: Number((st.deltaU / 1000).toFixed(3)),
    work_kJ: Number((st.workByGas / 1000).toFixed(3)),
    heat_kJ: Number((st.heat / 1000).toFixed(3)),
    deltaS: Number(st.deltaS.toFixed(3)),
  }));

  rows.push({
    step: 'Tổng chu trình',
    type: solution.cycle.cycleType,
    deltaU_kJ: Number((solution.netDeltaU / 1000).toFixed(3)),
    work_kJ: Number((solution.totalWorkByGas / 1000).toFixed(3)),
    heat_kJ: Number(((solution.totalHeatAbsorbed - solution.totalHeatReleased) / 1000).toFixed(3)),
    deltaS: Number(solution.netDeltaS.toFixed(3)),
  });

  return toTable(
    solution.cycle.label ?? 'Bảng cân bằng năng lượng chu trình',
    [
      { key: 'step', label: 'Quá trình', align: 'left' },
      { key: 'type', label: 'Loại', align: 'left' },
      { key: 'deltaU_kJ', label: 'ΔU', unit: 'kJ', align: 'right' },
      { key: 'work_kJ', label: 'Công W', unit: 'kJ', align: 'right' },
      { key: 'heat_kJ', label: 'Nhiệt Q', unit: 'kJ', align: 'right' },
      { key: 'deltaS', label: 'ΔS', unit: 'J/K', align: 'right' },
    ],
    rows,
  );
}
