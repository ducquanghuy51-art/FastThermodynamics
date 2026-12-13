import { ArrowRight, CheckCircle2, Play, XCircle } from 'lucide-react';
import { useMemo } from 'react';
import { createCarnotCycle, solveThermoCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';
import { renderSvg } from 'fastthermodynamics/svg';
import type { BatchTestReport, JsLibrary } from '../../types/atlas';

interface LibraryOverviewProps {
  library: JsLibrary;
  batchReport: BatchTestReport | null;
  onRunAllMwes: () => void;
  onSelectApi: (id: string) => void;
}

const SUBPATHS = [
  '.',
  './ir',
  './svg',
  './canvas',
  './themes',
  './errors',
  './serialization',
  './types',
] as const;

export function LibraryOverview({
  library,
  batchReport,
  onRunAllMwes,
  onSelectApi,
}: LibraryOverviewProps) {
  const heroSvg = useMemo(() => {
    const carnot = createCarnotCycle('hero_carnot', {
      Th: 680,
      Tc: 300,
      V1: 0.004,
      V2: 0.011,
      n: 1,
      i: 5,
    });
    const sol = solveThermoCycle(carnot);
    const scene = buildPVDiagramScene(sol, {
      width: 520,
      height: 300,
      theme: 'sgk-vietnam',
      showWorkArea: true,
      showIsotherms: true,
    });
    return renderSvg(scene, { title: 'Minh họa Chu trình Carnot (fastthermodynamics)' });
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Hero Summary Split */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-6 space-y-4">
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            <span>{library.packageName}</span>
            <span aria-hidden="true"> · </span>
            <span>v{library.version}</span>
            <span aria-hidden="true"> · </span>
            <span>Pure TypeScript ESM</span>
            <span aria-hidden="true"> · </span>
            <span>Zero dependencies</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {library.name} — Thư viện Nhiệt học, Chất khí &amp; Nhiệt động lực học
          </h1>

          <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
            {library.description}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRunAllMwes}
              disabled={batchReport?.running ?? false}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs sm:text-sm font-semibold bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>
                {batchReport?.running
                  ? `Đang kiểm định ${batchReport.completed}/${batchReport.total}...`
                  : 'Chạy kiểm định tất cả MWE'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectApi('ft-build-pv-diagram-scene')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <span>Mở giản đồ p-V mẫu</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="xl:col-span-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Kết xuất trực tiếp từ SceneIR + SvgDriver
            </span>
            <span className="font-mono">sgk-vietnam · Carnot p–V</span>
          </div>
          <div
            className="w-full overflow-x-auto flex justify-center rounded border border-slate-100 dark:border-slate-800 bg-white p-2"
            dangerouslySetInnerHTML={{ __html: heroSvg }}
          />
        </div>
      </section>

      {/* Clean KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-slate-200 dark:border-slate-800 py-5">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Tổng số API &amp; MWE</div>
          <div className="mt-1 text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {library.itemCount ?? 0}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Subpath exports chuẩn</div>
          <div className="mt-1 text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {SUBPATHS.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Theme đạt WCAG AA</div>
          <div className="mt-1 text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
            12 / 12
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Mã lỗi chuẩn hóa</div>
          <div className="mt-1 text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
            12
          </div>
        </div>
      </section>

      {/* Batch MWE Verification Results */}
      {batchReport && (
        <section
          aria-label="Kết quả kiểm định toàn bộ MWE"
          data-testid="batch-mwe-report"
          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Báo cáo Kiểm định 100% MWE trong trình duyệt
              </h2>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                {batchReport.completed}/{batchReport.total} hoàn thành · {batchReport.passed} đạt ·{' '}
                {batchReport.failed} thất bại · {batchReport.totalDurationMs.toFixed(0)} ms
              </p>
            </div>
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                batchReport.running
                  ? 'text-blue-700 dark:text-sky-400'
                  : batchReport.failed === 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {!batchReport.running &&
                (batchReport.failed === 0 ? (
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                ))}
              <span>
                {batchReport.running
                  ? 'Đang chạy Web Worker...'
                  : batchReport.failed === 0
                    ? 'Đạt 100% (0 failed)'
                    : `${batchReport.failed} ví dụ lỗi`}
              </span>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {batchReport.entries.map((entry) => (
              <div
                key={entry.itemId}
                className="px-5 py-2 flex items-center justify-between gap-4 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono font-semibold w-10 shrink-0 ${
                      entry.ok
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {entry.ok ? 'PASS' : 'FAIL'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectApi(entry.itemId)}
                    className="font-mono text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-sky-400 truncate text-left"
                  >
                    {entry.name}
                  </button>
                  <span className="font-mono text-slate-400 shrink-0 hidden sm:inline">
                    {entry.subpath}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-slate-400 shrink-0">
                  {entry.error ? entry.error : `${entry.durationMs.toFixed(1)} ms`}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7 Pillars Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            7 Trụ cột Phân loại API (MAJOR_PILLARS)
          </h2>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Subpaths: {SUBPATHS.join(' · ')}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {library.majorGroups.map((pillar) => {
            const count = pillar.groups.reduce((s, g) => s + g.items.length, 0);
            const sampleItems = pillar.groups.flatMap((g) => g.items).slice(0, 4);

            return (
              <div
                key={pillar.id}
                className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {pillar.name}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {count} API
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {pillar.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-x-3 gap-y-1.5">
                  {sampleItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectApi(item.id)}
                      className="font-mono text-xs text-blue-700 dark:text-sky-400 hover:underline text-left"
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
