import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useVirtualizer, useWindowVirtualizer } from '@tanstack/react-virtual';
import MidiRow from './MidiRow';
import MidiPlayer from './MidiPlayer';
import {
  MAX_MIDI_NAME_WIDTH,
  MIDI_NAME_WIDTH_STEP,
  MIN_MIDI_NAME_WIDTH,
} from '../../Hooks/midi/midiListLayout';
import useMidiNameWidth from '../../Hooks/midi/useMidiNameWidth';
import styles from './MidiList.module.css';

const GROUP_HEIGHT = 36;

const ROW_HEIGHT = 56;

const PLAYER_DOCK_HEIGHT = 176;

function rowsWithCollapsedGroups(listRows, expandedGroups) {
  const visible = [];
  let includeItems = true;
  listRows.forEach((row) => {
    if (!row) return;
    if (row.type === 'group') {
      visible.push(row);
      includeItems = expandedGroups.has(row.id);
      return;
    }
    if (includeItems) visible.push(row);
  });
  return visible;
}

function itemKey(visibleRows, index) {
  const row = visibleRows[index];
  if (!row) return index;
  return row.type === 'group' ? `g:${row.id}` : `i:${row.id}`;
}

function MidiList({
  host,
  rows,
  visibleCount,
  totalCount,
  filtersOn,
  songNames,
  onPatch,
  onRemove,
  onOpenDetail,
  player,
  selectedIds,
  onToggleSelect,
  onToggleSelectMany,
}) {
  const plugin = host === 'plugin';
  const listRef = useRef(null);
  const scrollParentRef = useRef(null);
  const dragRef = useRef(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  const [expandedGroups, setExpandedGroups] = useState(() => new Set());
  const { nameWidth, setLiveWidth, commitWidth, resetWidth } =
    useMidiNameWidth();
  const listRows = Array.isArray(rows) ? rows : [];
  const visibleRows = useMemo(
    () => rowsWithCollapsedGroups(listRows, expandedGroups),
    [listRows, expandedGroups],
  );
  const selected = selectedIds instanceof Set ? selectedIds : new Set();
  const visibleSelectableIds = useMemo(() => {
    const ids = [];
    const seen = new Set();
    visibleRows.forEach((row) => {
      if (!row || row.type === 'group' || !row.item || row.item.missing) return;
      const id = String(row.item.id);
      if (!id || seen.has(id)) return;
      seen.add(id);
      ids.push(id);
    });
    return ids;
  }, [visibleRows]);
  const selectedVisibleCount = visibleSelectableIds.filter((id) =>
    selected.has(id),
  ).length;
  const allVisibleSelected =
    visibleSelectableIds.length > 0 &&
    selectedVisibleCount === visibleSelectableIds.length;
  const playingId = player && player.playingId;
  const playerRowIndex = useMemo(() => {
    if (!playingId) return -1;
    return visibleRows.findIndex(
      (row) =>
        row &&
        row.type === 'item' &&
        row.item &&
        row.item.id === playingId,
    );
  }, [visibleRows, playingId]);

  const toggleGroup = useCallback((groupId) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  }, []);

  const onResizeMouseDown = useCallback(
    (event) => {
      if (event.button > 0) return;
      const startX = event.clientX;
      const startW = nameWidth;
      const previousCursor = document.body.style.cursor;
      document.body.style.cursor = 'col-resize';
      const handleMove = (moveEvent) => {
        setLiveWidth(startW + moveEvent.clientX - startX);
      };
      const handleUp = (upEvent) => {
        document.body.style.cursor = previousCursor;
        document.removeEventListener('mousemove', handleMove);
        document.removeEventListener('mouseup', handleUp);
        dragRef.current = null;
        commitWidth(startW + upEvent.clientX - startX);
      };
      dragRef.current = { handleMove, handleUp };
      document.addEventListener('mousemove', handleMove);
      document.addEventListener('mouseup', handleUp);
    },
    [commitWidth, nameWidth, setLiveWidth],
  );

  useEffect(() => {
    return () => {
      const drag = dragRef.current;
      if (!drag) return;
      document.removeEventListener('mousemove', drag.handleMove);
      document.removeEventListener('mouseup', drag.handleUp);
    };
  }, []);

  const onResizeKeyDown = useCallback(
    (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        commitWidth(nameWidth + MIDI_NAME_WIDTH_STEP);
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        commitWidth(nameWidth - MIDI_NAME_WIDTH_STEP);
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        commitWidth(MIN_MIDI_NAME_WIDTH);
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        commitWidth(MAX_MIDI_NAME_WIDTH);
      }
    },
    [commitWidth, nameWidth],
  );

  useLayoutEffect(() => {
    const element = listRef.current;
    if (!element) return undefined;
    const update = () => {
      const nextMargin = element.offsetTop;
      setScrollMargin((prev) => (prev === nextMargin ? prev : nextMargin));
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [visibleRows.length]);

  const estimateSize = useCallback(
    (index) => {
      const row = visibleRows[index];
      if (row && row.type === 'group') return GROUP_HEIGHT;
      if (index === playerRowIndex) return ROW_HEIGHT + PLAYER_DOCK_HEIGHT;
      return ROW_HEIGHT;
    },
    [visibleRows, playerRowIndex],
  );

  const getItemKey = useCallback(
    (index) => itemKey(visibleRows, index),
    [visibleRows],
  );

  const windowVirtualizer = useWindowVirtualizer({
    count: plugin ? 0 : visibleRows.length,
    estimateSize,
    overscan: 6,
    scrollMargin: plugin ? 0 : scrollMargin,
    getItemKey,
  });

  const elementVirtualizer = useVirtualizer({
    count: plugin ? visibleRows.length : 0,
    getScrollElement: () => (plugin ? scrollParentRef.current : null),
    estimateSize,
    overscan: 6,
    getItemKey,
    initialRect: { width: 1200, height: 800 },
  });

  const virtualizer = plugin ? elementVirtualizer : windowVirtualizer;

  useLayoutEffect(() => {
    virtualizer.measure();
  }, [visibleRows.length, playerRowIndex, virtualizer]);

  if (listRows.length === 0) {
    return (
      <p className={styles.empty} role="status" data-testid="midi-list-empty">
        {filtersOn
          ? 'No MIDI files match these filters.'
          : 'No MIDI files to show.'}
      </p>
    );
  }

  const list = (
    <div
      ref={listRef}
      className={styles.list}
      data-testid="midi-list"
      data-host={plugin ? 'plugin' : 'desktop'}
      data-visible={visibleCount}
      data-total={totalCount}
      style={{ '--midi-name-col': `${nameWidth}px` }}
    >
      <div className={styles.header}>
        <label className={styles.selectAll}>
          <input
            type="checkbox"
            checked={allVisibleSelected}
            disabled={
              visibleSelectableIds.length === 0 ||
              typeof onToggleSelectMany !== 'function'
            }
            aria-label="Select all visible MIDI files"
            onChange={() =>
              onToggleSelectMany(visibleSelectableIds, !allVisibleSelected)
            }
          />
        </label>
        <span aria-hidden="true" />
        <span className={styles.nameHeader}>
          <span className={styles.nameLabel} aria-hidden="true">
            Name
          </span>
          <span
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize name column"
            aria-valuemin={MIN_MIDI_NAME_WIDTH}
            aria-valuemax={MAX_MIDI_NAME_WIDTH}
            aria-valuenow={nameWidth}
            tabIndex={0}
            className={styles.nameResize}
            data-testid="midi-name-resize"
            title="Drag to show more of the name. Double-click to reset."
            onMouseDown={onResizeMouseDown}
            onKeyDown={onResizeKeyDown}
            onDoubleClick={resetWidth}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path
                d="M1.5 8h13M4.2 5.2 1.5 8l2.7 2.8M11.8 5.2 14.5 8l-2.7 2.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </span>
        <span aria-hidden="true">Key</span>
        <span aria-hidden="true">BPM</span>
        <span aria-hidden="true">Bars</span>
        <span aria-hidden="true">Role</span>
        <span aria-hidden="true">Instrument</span>
        <span aria-hidden="true">Style</span>
        <span aria-hidden="true">Quality</span>
        <span aria-hidden="true">Song</span>
        <span aria-hidden="true" />
      </div>
      <div
        className={styles.inner}
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const row = visibleRows[virtualRow.index];
          if (!row) return null;
          const groupOpen =
            row.type === 'group' && expandedGroups.has(row.id);
          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              className={styles.virtualRow}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${
                  plugin
                    ? virtualRow.start
                    : virtualRow.start -
                      (virtualizer.options.scrollMargin || 0)
                }px)`,
              }}
            >
              {row.type === 'group' ? (
                <h3 className={styles.groupHeading} data-testid="midi-group">
                  <button
                    type="button"
                    className={styles.group}
                    aria-expanded={groupOpen}
                    onClick={() => toggleGroup(row.id)}
                  >
                    <span className={styles.groupLabel}>{row.label}</span>
                    <span className={styles.groupCount}>{row.count}</span>
                  </button>
                </h3>
              ) : (
                <div>
                  <MidiRow
                    host={host}
                    item={row.item}
                    songNames={songNames}
                    onPatch={onPatch}
                    onRemove={onRemove}
                    onOpenDetail={onOpenDetail}
                    player={player}
                    selected={selected.has(row.item.id)}
                    selectedIds={selected}
                    onToggleSelect={onToggleSelect}
                  />
                  {virtualRow.index === playerRowIndex ? (
                    <MidiPlayer player={player} />
                  ) : null}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  if (plugin) {
    return (
      <div
        ref={scrollParentRef}
        className={styles.pluginScroll}
        data-testid="midi-list-scroll"
      >
        {list}
      </div>
    );
  }

  return list;
}

export default MidiList;
