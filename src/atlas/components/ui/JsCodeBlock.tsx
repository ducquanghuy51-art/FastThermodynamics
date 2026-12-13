import { Check, Copy, Play, RotateCcw } from 'lucide-react';
import { useState } from 'react';

interface JsCodeBlockProps {
  code: string;
  initialCode: string;
  onChange: (next: string) => void;
  onRun: () => void;
  running: boolean;
  caption?: string;
}

export function JsCodeBlock({
  code,
  initialCode,
  onChange,
  onRun,
  running,
  caption,
}: JsCodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in headless/sandbox environments
    }
  };

  const isModified = code !== initialCode;
  const lineCount = Math.max(6, Math.min(24, code.split('\n').length + 1));

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 min-w-0">
          <span className="font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
            Mã ví dụ (MWE)
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline font-mono whitespace-nowrap">ESM Sandbox</span>
          {isModified && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 dark:text-amber-400 whitespace-nowrap">Đã chỉnh sửa</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isModified && (
            <button
              type="button"
              onClick={() => onChange(initialCode)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Khôi phục</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
          </button>
          <button
            type="button"
            onClick={onRun}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>{running ? 'Đang chạy...' : 'Chạy mã'}</span>
          </button>
        </div>
      </div>

      <textarea
        value={code}
        onChange={(e) => onChange(e.target.value)}
        rows={lineCount}
        spellCheck={false}
        aria-label="Trình chỉnh sửa mã ví dụ MWE"
        className="w-full p-4 font-mono text-xs sm:text-[13px] leading-relaxed bg-slate-950 text-slate-100 focus:outline-none resize-y"
      />

      {caption && (
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          {caption}
        </div>
      )}
    </div>
  );
}
