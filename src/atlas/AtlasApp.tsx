import { useCallback, useState } from 'react';
import { ATLAS_LIBRARIES } from './data/libraries';
import { useLibraryExplorer } from './hooks/useLibraryExplorer';
import { useTheme } from './hooks/useTheme';
import { runAllMwes } from './runtime/workerRunner';
import type { BatchTestReport } from './types/atlas';
import { TopBar } from './components/layout/TopBar';
import { Sidebar } from './components/sidebar/Sidebar';
import { LibraryOverview } from './components/overview/LibraryOverview';
import { ApiDetail } from './components/detail/ApiDetail';

export function AtlasApp() {
  const { theme, toggleTheme } = useTheme();
  const explorer = useLibraryExplorer(ATLAS_LIBRARIES);
  const [batchReport, setBatchReport] = useState<BatchTestReport | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleRunAllMwes = useCallback(async () => {
    explorer.selectApi(null);
    const finalReport = await runAllMwes(explorer.allItems, (progress) => {
      setBatchReport(progress);
    });
    setBatchReport(finalReport);
  }, [explorer]);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopBar
        library={explorer.activeLibrary}
        selectedApi={explorer.selectedApi}
        onGoOverview={() => explorer.selectApi(null)}
        onRunAllMwes={() => void handleRunAllMwes()}
        batchReport={batchReport}
        uiTheme={theme}
        onToggleTheme={toggleTheme}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <Sidebar
          libraries={explorer.libraries}
          activeLibrary={explorer.activeLibrary}
          filteredMajorGroups={explorer.filteredMajorGroups}
          selectedApiId={explorer.selectedApiId}
          searchQuery={explorer.searchQuery}
          expandedPillars={explorer.expandedPillars}
          onSelectLibrary={explorer.selectLibrary}
          onSelectApi={explorer.selectApi}
          onSearchChange={explorer.setSearchQuery}
          onTogglePillar={explorer.togglePillar}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto">
          {explorer.selectedApi ? (
            <ApiDetail
              item={explorer.selectedApi}
              onSelectApi={explorer.selectApi}
              onBackOverview={() => explorer.selectApi(null)}
            />
          ) : (
            <LibraryOverview
              library={explorer.activeLibrary}
              batchReport={batchReport}
              onRunAllMwes={() => void handleRunAllMwes()}
              onSelectApi={explorer.selectApi}
            />
          )}
        </main>
      </div>
    </div>
  );
}
