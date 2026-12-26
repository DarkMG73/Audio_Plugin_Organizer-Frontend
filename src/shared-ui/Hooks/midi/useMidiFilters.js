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

export default function useMidiFilters(items, packRules, song) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [hideLowQuality, setHideLowQuality] = useState(false);
  const [groupBy, setGroupBy] = useState('none');
  const [sortBy, setSortBy] = useState('name');
  const [bpmMin, setBpmMin] = useState('');
  const [bpmMax, setBpmMax] = useState('');
  const [songUsageKind, setSongUsageKind] = useState(null);
  const songName = song && song.songName;
  const songKey = song && song.key;
  const songKeyMode = song && song.keyMode;
  const songBpm = song && song.bpm;
  const compatible = Boolean(song && song.compatible);

  const liveQuery = useMemo(
    () => ({
      search: searchQuery,
      filters,
      hideLowQuality,
      bpmMin,
      bpmMax,
      songUsageKind,
      songName,
      songKey,
      songKeyMode,
      songBpm,
      compatible,
    }),
    [
      searchQuery,
      filters,
      hideLowQuality,
      bpmMin,
      bpmMax,
      songUsageKind,
      songName,
      songKey,
      songKeyMode,
      songBpm,
      compatible,
    ],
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

  const toggleSongChip = useCallback((kind) => {
    if (kind !== 'used' && kind !== 'considering') return;
    setSongUsageKind((prev) => (prev === kind ? null : kind));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({});
    setSearchQuery('');
    setHideLowQuality(false);
    setBpmMin('');
    setBpmMax('');
    setSongUsageKind(null);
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
    songUsageKind,
    toggleSongChip,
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
