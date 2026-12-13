import { useEffect, useMemo, useRef, useState } from 'react';
import { renderCanvas } from 'fastthermodynamics/canvas';
import { renderSvg } from 'fastthermodynamics/svg';
import { THEME_IDS } from 'fastthermodynamics/themes';
import type { SceneIR, ThemeId } from 'fastthermodynamics/types';
import type { MweExecutionResult } from '../../types/atlas';

type RunnerTab = 'svg' | 'canvas' | 'metrics' | 'table' | 'swatches' | 'json';

const ALL_TABS: readonly { id: RunnerTab; label: string }[] = [
  { id: 'svg', label: 'SVG' },
  { id: 'canvas', label: 'Canvas' },
  { id: 'metrics', label: 'Metrics' },
  { id: 'table', label: 'Table' },
  { id: 'swatches', label: 'Swatches' },
  { id: 'json', label: 'JSON' },
];

interface JsLiveRunnerProps {
  result: MweExecutionResult | null;
  running: boolean;
}

export function JsLiveRunner({ result, running }: JsLiveRunnerProps) {
  const [activeTab, setActiveTab] = useState<RunnerTab>('svg');
  const [themeOverride, setThemeOverride] = useState<ThemeId | 'default'>('default');
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Pick the richest default tab whenever a new execution result arrives
  useEffect(() => {
    if (!result) return;
    setThemeOverride('default');
    setHiddenLayers({});
    if (!result.ok) {
      setActiveTab('json');
    } else if (result.svg || result.scene) {
      setActiveTab('svg');
    } else if (result.swatches && result.swatches.length > 0) {
      setActiveTab('swatches');
    } else if (result.table) {
      setActiveTab('table');
    } else if (result.metrics && result.metrics.length > 0) {
      setActiveTab('metrics');
    } else {
      setActiveTab('json');
    }
  }, [result]);

  const effectiveScene: SceneIR | undefined = useMemo(() => {
    if (!result?.scene) return undefined;
    if (themeOverride === 'default') return result.scene;
    return { ...result.scene, theme: themeOverride };
  }, [result?.scene, themeOverride]);

  const visibleLayerIds = useMemo(() => {
    if (!effectiveScene) return undefined;
    return effectiveScene.layers.filter((l) => !hiddenLayers[l.id]).map((l) => l.id);
  }, [effectiveScene, hiddenLayers]);

  const renderedSvg = useMemo(() => {
    if (effectiveScene) {
      return renderSvg(effectiveScene, { visibleLayers: visibleLayerIds });
    }
    return result?.svg;
  }, [effectiveScene, visibleLayerIds, result?.svg]);

  // Draw SceneIR directly via fastthermodynamics/canvas whenever Canvas tab is active
  useEffect(() => {
    if (activeTab !== 'canvas' || !effectiveScene || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    canvas.width = Math.round(effectiveScene.width * dpr);
    canvas.height = Math.round(effectiveScene.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderCanvas(effectiveScene, ctx as unknown as Parameters<typeof renderCanvas>[1], {
      visibleLayers: visibleLayerIds,
    });
  }, [activeTab, effectiveScene, visibleLayerIds]);

  const tabHasData = (tab: RunnerTab): boolean => {
    if (!result) return false;
    switch (tab) {
      case 'svg':
        return Boolean(result.svg || result.scene);
      case 'canvas':
        return Boolean(result.scene);
      case 'metrics':
        return Boolean(result.metrics && result.metrics.length > 0);
      case 'table':
        return Boolean(result.table);
      case 'swatches':
        return Boolean(result.swatches && result.swatches.length > 0);
      case 'json':
        return true;
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      {/* Tab Header */}
      <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Chế độ xem kết quả" className="flex flex-wrap items-center gap-1">
          {ALL_TABS.map((t) => {
            const has = tabHasData(t.id);
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-sky-400 shadow-xs border border-slate-200 dark:border-slate-700'
                    : has
                      ? 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                      : 'text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
          {running ? (
            <span className="text-slate-500 dark:text-slate-400">Đang thực thi...</span>
          ) : result ? (
            <span
              className={
                result.ok
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }
            >
              {result.ok ? 'Thành công' : 'Lỗi'} · {result.durationMs.toFixed(1)} ms
            </span>
          ) : null}
        </div>
      </div>

      {/* Optional SceneIR Layer & Theme Bar */}
      {effectiveScene && (activeTab === 'svg' || activeTab === 'canvas') && (
        <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-50/50 dark:bg-slate-950/40">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Lớp SceneIR:</span>
            {effectiveScene.layers.map((layer) => {
              const visible = !hiddenLayers[layer.id];
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() =>
                    setHiddenLayers((prev) => ({ ...prev, [layer.id]: !prev[layer.id] }))
                  }
                  aria-pressed={visible}
                  className={`px-2 py-0.5 rounded border text-[11px] transition-colors whitespace-nowrap ${
                    visible
                      ? 'border-blue-300 dark:border-sky-700 bg-blue-50 dark:bg-sky-950/60 text-blue-800 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-400 line-through'
                  }`}
                >
                  {layer.label ?? layer.id}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="scene-theme-override" className="text-slate-500 dark:text-slate-400">
              Theme:
            </label>
            <select
              id="scene-theme-override"
              value={themeOverride}
              onChange={(e) => setThemeOverride(e.target.value as ThemeId | 'default')}
              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px] text-slate-800 dark:text-slate-200"
            >
              <option value="default">Mặc định ({result?.scene?.theme})</option>
              {THEME_IDS.map((tid) => (
                <option key={tid} value={tid}>
                  {tid}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Result Body */}
      <div className="p-4 min-h-[260px]">
        {!result && !running && (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            Bấm &ldquo;Chạy mã&rdquo; để thực thi MWE trong Web Worker sandbox.
          </div>
        )}

        {result && !result.ok && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-md border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs font-mono text-rose-800 dark:text-rose-300"
          >
            {result.error}
          </div>
        )}

        {result && activeTab === 'svg' && (
          renderedSvg ? (
            <div className="flex flex-col items-center gap-3">
              <div
                data-testid="live-svg-output"
                className="w-full overflow-x-auto flex justify-center rounded-md border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-950"
                dangerouslySetInnerHTML={{ __html: renderedSvg }}
              />
              {effectiveScene && effectiveScene.latexLabels.length > 0 && (
                <div className="w-full text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Nhãn KaTeX:</span>
                  {effectiveScene.latexLabels.map((lbl) => (
                    <code key={lbl.id} className="font-mono text-[11px] text-blue-700 dark:text-sky-400">
                      {lbl.latex}
                    </code>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              API này không xuất đồ họa SVG. Hãy xem tab Metrics, Table, Swatches hoặc JSON.
            </div>
          )
        )}

        {result && activeTab === 'canvas' && (
          effectiveScene ? (
            <div className="flex justify-center rounded-md border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-950 overflow-x-auto">
              <canvas
                ref={canvasRef}
                data-testid="live-canvas-output"
                style={{ width: effectiveScene.width, height: effectiveScene.height }}
                className="max-w-full h-auto"
              />
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              Cần đối tượng SceneIR để kết xuất trên Canvas 2D.
            </div>
          )
        )}

        {result && activeTab === 'metrics' && (
          result.metrics && result.metrics.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {result.metrics.map((m, idx) => (
                <div
                  key={`${m.label}-${idx}`}
                  className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">{m.label}</div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {m.value}
                    </span>
                    {m.unit && (
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {m.unit}
                      </span>
                    )}
                  </div>
                  {m.note && (
                    <div className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {m.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              Không có thẻ chỉ số Metrics riêng; xem toàn bộ đầu ra trong tab JSON.
            </div>
          )
        )}

        {result && activeTab === 'table' && (
          result.table ? (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {result.table.title}
              </h4>
              <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                      {result.table.columns.map((col) => (
                        <th
                          key={col.key}
                          className={`px-3 py-2 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap ${
                            col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                          }`}
                        >
                          {col.label}
                          {col.unit ? <span className="font-mono font-normal text-slate-400 ml-1">({col.unit})</span> : null}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {result.table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        {result.table!.columns.map((col) => (
                          <td
                            key={col.key}
                            className={`px-3 py-2 font-mono tabular-nums text-slate-800 dark:text-slate-200 ${
                              col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                            }`}
                          >
                            {String(row[col.key] ?? '—')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              API này không trả về đối tượng ThermoTable.
            </div>
          )
        )}

        {result && activeTab === 'swatches' && (
          result.swatches && result.swatches.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.swatches.map(({ theme, contrast, wcagAA }) => (
                <div
                  key={theme.id}
                  className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 space-y-2.5"
                  style={{ backgroundColor: theme.slots.canvas, color: theme.slots.ink }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold">{theme.meta.name}</div>
                      <div className="text-[11px] font-mono opacity-80">
                        {theme.id} · {theme.meta.mode} · {theme.meta.category}
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums">
                      <div className="font-semibold">{contrast.toFixed(2)}:1</div>
                      <div className="text-[10px] opacity-85">
                        {wcagAA ? 'WCAG AA Đạt' : 'Chưa đạt'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      ['ink', theme.slots.ink],
                      ['primary', theme.slots.primary],
                      ['secondary', theme.slots.secondary],
                      ['accent', theme.slots.accent],
                      ['highlight', theme.slots.highlight],
                      ['axis', theme.slots.axis],
                      ['grid', theme.slots.grid],
                    ].map(([slotName, hex]) => (
                      <div key={slotName} className="flex items-center gap-1 text-[10px] font-mono">
                        <span
                          className="inline-block w-4 h-4 rounded border border-black/15"
                          style={{ backgroundColor: hex }}
                          title={`${slotName}: ${hex}`}
                        />
                        <span className="opacity-80">{slotName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              API này không trả về ThemeSpec; xem nhóm Trụ cột 4 (Themes & Màu sắc).
            </div>
          )
        )}

        {result && activeTab === 'json' && (
          <pre
            data-testid="live-json-output"
            className="p-3.5 rounded-md bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto max-h-[420px]"
          >
            {result.json}
          </pre>
        )}
      </div>
    </div>
  );
}
