import type { JsLibrary } from '../../types/atlas';

interface LibrarySwitcherProps {
  libraries: readonly JsLibrary[];
  activeLibraryId: string;
  onSelectLibrary: (id: string) => void;
}

export function LibrarySwitcher({
  libraries,
  activeLibraryId,
  onSelectLibrary,
}: LibrarySwitcherProps) {
  return (
    <div className="p-3 border-b border-slate-200 dark:border-slate-800">
      <label
        htmlFor="jsatlas-library-select"
        className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
      >
        Gói tính toán js-compute
      </label>
      <select
        id="jsatlas-library-select"
        value={activeLibraryId}
        onChange={(e) => onSelectLibrary(e.target.value)}
        className="w-full px-2.5 py-2 text-[13px] font-mono font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-sky-400"
      >
        {libraries.map((lib) => (
          <option key={lib.id} value={lib.id}>
            {lib.packageName} ({lib.itemCount ?? 0} API)
          </option>
        ))}
      </select>
    </div>
  );
}
