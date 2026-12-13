import { ChevronDown, ChevronRight, Search, X } from 'lucide-react';
import type { JsLibrary, JsMajorGroup } from '../../types/atlas';
import { LibrarySwitcher } from './LibrarySwitcher';

interface SidebarProps {
  libraries: readonly JsLibrary[];
  activeLibrary: JsLibrary;
  filteredMajorGroups: readonly JsMajorGroup[];
  selectedApiId: string | null;
  searchQuery: string;
  expandedPillars: Record<string, boolean>;
  onSelectLibrary: (id: string) => void;
  onSelectApi: (id: string | null) => void;
  onSearchChange: (q: string) => void;
  onTogglePillar: (pillarId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  libraries,
  activeLibrary,
  filteredMajorGroups,
  selectedApiId,
  searchQuery,
  expandedPillars,
  onSelectLibrary,
  onSelectApi,
  onSearchChange,
  onTogglePillar,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelectItem = (id: string | null) => {
    onSelectApi(id);
    onCloseMobile();
  };

  const content = (
    <aside
      aria-label="Danh mục API fastthermodynamics"
      className="w-72 lg:w-80 shrink-0 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 lg:hidden">
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Danh mục 7 Trụ cột
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng danh mục"
          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <LibrarySwitcher
        libraries={libraries}
        activeLibraryId={activeLibrary.id}
        onSelectLibrary={onSelectLibrary}
      />

      {/* Instant Search */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm API, subpath, định luật..."
            aria-label="Tìm kiếm API"
            className="w-full pl-8 pr-7 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-sky-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => handleSelectItem(null)}
          className={`mt-2 w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
            selectedApiId === null
              ? 'bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Tổng quan gói & Kiểm định MWE
        </button>
      </div>

      {/* 7-Pillar Tree */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {filteredMajorGroups.length === 0 ? (
          <div className="px-3 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Không tìm thấy API khớp với &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          filteredMajorGroups.map((pillar) => {
            const isOpen = searchQuery.trim().length > 0 || (expandedPillars[pillar.id] ?? true);
            const pillarCount = pillar.groups.reduce((s, g) => s + g.items.length, 0);

            return (
              <div key={pillar.id} className="pb-1">
                <button
                  type="button"
                  onClick={() => onTogglePillar(pillar.id)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {pillar.name}
                    </span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                    {pillarCount}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-0.5 ml-3 pl-2 border-l border-slate-200 dark:border-slate-800 space-y-2">
                    {pillar.groups.map((group) => (
                      <div key={group.id}>
                        <div className="px-2 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                          {group.name}
                        </div>
                        <ul className="space-y-0.5">
                          {group.items.map((item) => {
                            const active = item.id === selectedApiId;
                            return (
                              <li key={item.id}>
                                <button
                                  type="button"
                                  onClick={() => handleSelectItem(item.id)}
                                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left transition-colors ${
                                    active
                                      ? 'bg-blue-700 text-white dark:bg-sky-500 dark:text-slate-950 font-medium'
                                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  <span className="font-mono text-xs truncate">{item.name}</span>
                                  <span
                                    className={`font-mono text-[10px] shrink-0 ${
                                      active
                                        ? 'text-blue-100 dark:text-slate-800'
                                        : 'text-slate-400 dark:text-slate-500'
                                    }`}
                                  >
                                    {item.subpath}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="relative z-10 h-full">{content}</div>
          <button
            type="button"
            aria-label="Đóng lớp phủ danh mục"
            onClick={onCloseMobile}
            className="flex-1 bg-slate-950/40"
          />
        </div>
      )}
    </>
  );
}
