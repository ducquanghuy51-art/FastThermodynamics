import { ChevronRight, Menu, Moon, Play, Sun } from 'lucide-react';
import type { BatchTestReport, JsApiItem, JsLibrary } from '../../types/atlas';
import type { UiTheme } from '../../hooks/useTheme';

interface TopBarProps {
  library: JsLibrary;
  selectedApi: JsApiItem | null;
  onGoOverview: () => void;
  onRunAllMwes: () => void;
  batchReport: BatchTestReport | null;
  uiTheme: UiTheme;
  onToggleTheme: () => void;
  onToggleMobileSidebar: () => void;
}

export function TopBar({
  library,
  selectedApi,
  onGoOverview,
  onRunAllMwes,
  batchReport,
  uiTheme,
  onToggleTheme,
  onToggleMobileSidebar,
}: TopBarProps) {
  return (
    <header className="h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile menu + Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label="Mở danh mục API"
          className="lg:hidden p-2 -ml-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
          <button
            type="button"
            onClick={onGoOverview}
            className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            JSAtlas
          </button>
          <ChevronRight className="hidden sm:block w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <button
            type="button"
            onClick={onGoOverview}
            className={`hidden sm:inline-block font-mono text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 ${
              selectedApi
                ? 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                : 'font-semibold text-blue-700 dark:text-sky-400'
            }`}
          >
            {library.packageName}
          </button>
          {selectedApi && (
            <>
              <ChevronRight className="hidden md:block w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline-block font-mono text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {selectedApi.name}
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Right: Primary batch verification action + Theme toggle */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {batchReport && !batchReport.running && (
          <span
            data-testid="topbar-batch-summary"
            className={`hidden md:inline-block font-mono text-xs tabular-nums whitespace-nowrap ${
              batchReport.failed === 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {batchReport.passed}/{batchReport.total} đạt · {batchReport.failed} lỗi
          </span>
        )}

        <button
          type="button"
          onClick={onRunAllMwes}
          disabled={batchReport?.running ?? false}
          className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-md text-xs font-semibold bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          <span>
            {batchReport?.running ? (
              `Đang kiểm định (${batchReport.completed}/${batchReport.total})...`
            ) : (
              <>
                <span className="sm:hidden">Kiểm định MWE</span>
                <span className="hidden sm:inline">Chạy kiểm định tất cả MWE</span>
              </>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={uiTheme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
          className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          {uiTheme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
