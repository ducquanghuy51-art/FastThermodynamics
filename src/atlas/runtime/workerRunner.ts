import type { BatchTestEntry, BatchTestReport, JsApiItem, MweExecutionResult } from '../types/atlas';

interface PendingTask {
  resolve: (result: MweExecutionResult) => void;
  timer: ReturnType<typeof setTimeout>;
}

let workerInstance: Worker | null = null;
let taskCounter = 0;
const pendingTasks = new Map<number, PendingTask>();

function ensureWorker(): Worker {
  if (!workerInstance) {
    workerInstance = new Worker(new URL('./sandboxWorker.ts', import.meta.url), {
      type: 'module',
    });
    workerInstance.onmessage = (event: MessageEvent<{ id: number; result: MweExecutionResult }>) => {
      const { id, result } = event.data;
      const pending = pendingTasks.get(id);
      if (pending) {
        clearTimeout(pending.timer);
        pendingTasks.delete(id);
        pending.resolve(result);
      }
    };
    workerInstance.onerror = (err) => {
      for (const [id, pending] of pendingTasks.entries()) {
        clearTimeout(pending.timer);
        pending.resolve({
          ok: false,
          durationMs: 0,
          json: JSON.stringify({ error: err.message || 'Sandbox worker error' }, null, 2),
          logs: [],
          error: err.message || 'Sandbox worker error',
        });
        pendingTasks.delete(id);
      }
      workerInstance?.terminate();
      workerInstance = null;
    };
  }
  return workerInstance;
}

export function runMweInSandbox(code: string, timeoutMs = 5000): Promise<MweExecutionResult> {
  return new Promise((resolve) => {
    const worker = ensureWorker();
    const id = ++taskCounter;
    const timer = setTimeout(() => {
      pendingTasks.delete(id);
      workerInstance?.terminate();
      workerInstance = null;
      resolve({
        ok: false,
        durationMs: timeoutMs,
        json: JSON.stringify({ error: `Execution timed out after ${timeoutMs} ms.` }, null, 2),
        logs: [],
        error: `Execution timed out after ${timeoutMs} ms.`,
      });
    }, timeoutMs);

    pendingTasks.set(id, { resolve, timer });
    worker.postMessage({ id, code });
  });
}

export async function runAllMwes(
  items: readonly JsApiItem[],
  onProgress?: (report: BatchTestReport) => void,
): Promise<BatchTestReport> {
  const start = performance.now();
  const entries: BatchTestEntry[] = [];
  let passed = 0;
  let failed = 0;

  onProgress?.({
    running: true,
    total: items.length,
    completed: 0,
    passed: 0,
    failed: 0,
    totalDurationMs: 0,
    entries: [],
  });

  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    const res = await runMweInSandbox(item.exampleCode);
    if (res.ok) passed++;
    else failed++;

    entries.push({
      itemId: item.id,
      name: item.name,
      subpath: item.subpath,
      ok: res.ok,
      durationMs: res.durationMs,
      ...(res.error !== undefined ? { error: res.error } : {}),
    });

    if (onProgress && (i % 4 === 0 || i === items.length - 1)) {
      onProgress({
        running: i < items.length - 1,
        total: items.length,
        completed: i + 1,
        passed,
        failed,
        totalDurationMs: performance.now() - start,
        entries: [...entries],
      });
    }
  }

  return {
    running: false,
    total: items.length,
    completed: items.length,
    passed,
    failed,
    totalDurationMs: performance.now() - start,
    entries,
  };
}
