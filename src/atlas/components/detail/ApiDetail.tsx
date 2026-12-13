import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { runMweInSandbox } from '../../runtime/workerRunner';
import type { JsApiItem, MweExecutionResult } from '../../types/atlas';
import { JsCodeBlock } from '../ui/JsCodeBlock';
import { JsLiveRunner } from '../ui/JsLiveRunner';

interface ApiDetailProps {
  item: JsApiItem;
  onSelectApi: (id: string) => void;
  onBackOverview: () => void;
}

export function ApiDetail({ item, onSelectApi, onBackOverview }: ApiDetailProps) {
  const [code, setCode] = useState<string>(item.exampleCode);
  const [running, setRunning] = useState<boolean>(false);
  const [result, setResult] = useState<MweExecutionResult | null>(null);

  const execute = useCallback(async (sourceCode: string) => {
    setRunning(true);
    const res = await runMweInSandbox(sourceCode);
    setResult(res);
    setRunning(false);
  }, []);

  useEffect(() => {
    setCode(item.exampleCode);
    void execute(item.exampleCode);
  }, [item.id, item.exampleCode, execute]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-5">
        <button
          type="button"
          onClick={onBackOverview}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Quay lại Tổng quan</span>
        </button>

        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {item.name}
          </h1>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {item.kind} · subpath {item.subpath}
          </span>
        </div>

        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{item.title}</p>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.summary}</p>
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {item.definition}
        </p>
      </div>

      {/* Signature */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Chữ ký (Signature)
        </h2>
        <pre className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900 font-mono text-xs sm:text-[13px] text-slate-900 dark:text-sky-300 overflow-x-auto">
          {item.syntax.signature}
        </pre>
      </section>

      {/* Parameters Table */}
      {item.syntax.parameters.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Tham số</h2>
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-left">
                  <th className="px-3.5 py-2.5 font-semibold text-slate-700 dark:text-slate-300">
                    Tên
                  </th>
                  <th className="px-3.5 py-2.5 font-semibold text-slate-700 dark:text-slate-300">
                    Kiểu
                  </th>
                  <th className="px-3.5 py-2.5 font-semibold text-slate-700 dark:text-slate-300">
                    Bắt buộc
                  </th>
                  <th className="px-3.5 py-2.5 font-semibold text-slate-700 dark:text-slate-300">
                    Mô tả
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {item.syntax.parameters.map((p) => (
                  <tr key={p.name}>
                    <td className="px-3.5 py-2.5 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {p.name}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-blue-700 dark:text-sky-400 whitespace-nowrap">
                      {p.type}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {p.required ? 'Bắt buộc' : 'Tùy chọn'}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-600 dark:text-slate-300">
                      {p.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Editable MWE Code & Live Runner */}
      <section className="space-y-4">
        <JsCodeBlock
          code={code}
          initialCode={item.exampleCode}
          onChange={setCode}
          onRun={() => void execute(code)}
          running={running}
          {...(item.exampleCaption !== undefined ? { caption: item.exampleCaption } : {})}
        />

        <JsLiveRunner result={result} running={running} />
      </section>

      {/* Related APIs */}
      {item.relatedApis.length > 0 && (
        <section className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            API liên quan
          </h2>
          <ul className="space-y-1.5 text-xs">
            {item.relatedApis.map((rel) => (
              <li key={rel.name} className="flex items-baseline gap-2">
                {rel.targetId ? (
                  <button
                    type="button"
                    onClick={() => onSelectApi(rel.targetId!)}
                    className="font-mono font-medium text-blue-700 dark:text-sky-400 hover:underline"
                  >
                    {rel.name}
                  </button>
                ) : (
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                    {rel.name}
                  </span>
                )}
                <span className="text-slate-500 dark:text-slate-400">— {rel.note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
