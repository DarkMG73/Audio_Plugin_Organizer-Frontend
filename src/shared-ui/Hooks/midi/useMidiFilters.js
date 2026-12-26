import { useCallback, useMemo, useState } from 'react';
import useDebouncedValue from '../useDebouncedValue';
import {
  filterMidiItems,
  flattenMidiGroups,
  groupMidiItems,
  hasActiveMidiFilters,
  midiFacetOptions,
  midiFilterOptionCounts,
  sortMidiItems,
} from './filterMidiList';

export default function useMidiFilters(items, packRules) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [hideLowQuality, setHideLowQuality] = useState(false);
  const [groupBy, setGroupBy] = useState('none');
  const [sortBy, setSortBy] = useState('name');
  const [bpmMin, setBpmMin] = useState('');
  const [bpmMax, setBpmMax] = useState('');

  const liveQuery = useMemo(
    () => ({
      search: searchQuery,
      filters,
      hideLowQuality,
      bpmMin,
      bpmMax,
    }),
    [searchQuery, filters, hideLowQuality, bpmMin, bpmMax],
  );
  const query = useDebouncedValue(liveQuery);

  const toggleFilter = useCallback((topic, value) => {
    setFilters((prev) => {
      const current = Array.isArray(prev[topic]) ? prev[topic] : [];
      const exists = current.some((item) => String(item) === String(value));
      const nextValues = exists
        ? current.filter((item) => String(item) !== String(value))
        : current.concat(value);
      return { ...prev, [topic]: nextValues };
    });
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({});
    setSearchQuery('');
    setHideLowQuality(false);
    setBpmMin('');
    setBpmMax('');
  }, []);

  const filteredItems = useMemo(
    () => filterMidiItems(items, query, packRules),
    [items, query, packRules],
  );
  const sortedItems = useMemo(
    () => sortMidiItems(filteredItems, sortBy),
    [filteredItems, sortBy],
  );
  const groups = useMemo(
    () => groupMidiItems(sortedItems, groupBy, packRules),
    [sortedItems, groupBy, packRules],
  );
  const rows = useMemo(() => flattenMidiGroups(groups), [groups]);
  const facets = useMemo(
    () => midiFacetOptions(items, packRules),
    [items, packRules],
  );
  const counts = useMemo(
    () => midiFilterOptionCounts(items, packRules),
    [items, packRules],
  );
  const totalCount = Array.isArray(items) ? items.length : 0;
  const visibleCount = sortedItems.length;
  const filtersOn = hasActiveMidiFilters(query);

  return {
    searchQuery,
    setSearchQuery,
    filters,
    toggleFilter,
    clearFilters,
    hideLowQuality,
    setHideLowQuality,
    groupBy,
    setGroupBy,
    sortBy,
    setSortBy,
    bpmMin,
    bpmMax,
    setBpmMin,
    setBpmMax,
    filteredItems: sortedItems,
    groups,
    rows,
    facets,
    counts,
    totalCount,
    visibleCount,
    filtersOn,
  };
}
