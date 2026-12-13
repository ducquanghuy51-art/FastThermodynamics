import { useCallback, useMemo, useState } from 'react';
import type { JsApiItem, JsLibrary, JsMajorGroup } from '../types/atlas';

export function useLibraryExplorer(libraries: readonly JsLibrary[]) {
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>(libraries[0]?.id ?? '');
  const [selectedApiId, setSelectedApiId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedPillars, setExpandedPillars] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const lib of libraries) {
      for (const mg of lib.majorGroups) {
        init[mg.id] = true;
      }
    }
    return init;
  });

  const activeLibrary = useMemo<JsLibrary>(() => {
    return libraries.find((l) => l.id === selectedLibraryId) ?? libraries[0]!;
  }, [libraries, selectedLibraryId]);

  const allItems = useMemo<JsApiItem[]>(() => {
    const list: JsApiItem[] = [];
    for (const mg of activeLibrary.majorGroups) {
      for (const g of mg.groups) {
        list.push(...g.items);
      }
    }
    return list;
  }, [activeLibrary]);

  const itemMap = useMemo<Map<string, JsApiItem>>(() => {
    const map = new Map<string, JsApiItem>();
    for (const item of allItems) {
      map.set(item.id, item);
    }
    return map;
  }, [allItems]);

  const selectedApi = useMemo<JsApiItem | null>(() => {
    if (!selectedApiId) return null;
    return itemMap.get(selectedApiId) ?? null;
  }, [itemMap, selectedApiId]);

  const filteredMajorGroups = useMemo<JsMajorGroup[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeLibrary.majorGroups;

    return activeLibrary.majorGroups
      .map((mg) => {
        const groups = mg.groups
          .map((g) => ({
            ...g,
            items: g.items.filter(
              (item) =>
                item.name.toLowerCase().includes(q) ||
                item.title.toLowerCase().includes(q) ||
                item.summary.toLowerCase().includes(q) ||
                item.subpath.toLowerCase().includes(q) ||
                item.kind.toLowerCase().includes(q),
            ),
          }))
          .filter((g) => g.items.length > 0);
        return { ...mg, groups };
      })
      .filter((mg) => mg.groups.length > 0);
  }, [activeLibrary, searchQuery]);

  const togglePillar = useCallback((pillarId: string) => {
    setExpandedPillars((prev) => ({ ...prev, [pillarId]: !prev[pillarId] }));
  }, []);

  const selectLibrary = useCallback((id: string) => {
    setSelectedLibraryId(id);
    setSelectedApiId(null);
    setSearchQuery('');
  }, []);

  const selectApi = useCallback((id: string | null) => {
    setSelectedApiId(id);
  }, []);

  return {
    libraries,
    activeLibrary,
    allItems,
    itemMap,
    selectedApi,
    selectedApiId,
    searchQuery,
    setSearchQuery,
    filteredMajorGroups,
    expandedPillars,
    togglePillar,
    selectLibrary,
    selectApi,
  };
}
