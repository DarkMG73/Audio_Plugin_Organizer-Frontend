import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import MidiRow from './MidiRow';
import styles from './MidiList.module.css';

const GROUP_HEIGHT = 36;

const ROW_HEIGHT = 56;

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

function MidiList({
  rows,
  visibleCount,
  totalCount,
  filtersOn,
  songNames,
  onPatch,
  onRemove,
  onOpenDetail,
}) {
  const listRef = useRef(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  const [expandedGroups, setExpandedGroups] = useState(() => new Set());
  const listRows = Array.isArray(rows) ? rows : [];
  const visibleRows = useMemo(
    () => rowsWithCollapsedGroups(listRows, expandedGroups),
    [listRows, expandedGroups],
  );

  const toggleGroup = useCallback((groupId) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  }, []);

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
    (index) =>
      visibleRows[index] && visibleRows[index].type === 'group'
        ? GROUP_HEIGHT
        : ROW_HEIGHT,
    [visibleRows],
  );

  const virtualizer = useWindowVirtualizer({
    count: visibleRows.length,
    estimateSize,
    overscan: 6,
    scrollMargin,
    getItemKey: (index) => {
      const row = visibleRows[index];
      if (!row) return index;
      return row.type === 'group' ? `g:${row.id}` : `i:${row.id}`;
    },
  });

  useLayoutEffect(() => {
    virtualizer.measure();
  }, [visibleRows.length, virtualizer]);

  if (listRows.length === 0) {
    return (
      <p className={styles.empty} role="status" data-testid="midi-list-empty">
        {filtersOn
          ? 'No MIDI files match these filters.'
          : 'No MIDI files to show.'}
      </p>
    );
  }

  return (
    <div
      ref={listRef}
      className={styles.list}
      data-testid="midi-list"
      data-visible={visibleCount}
      data-total={totalCount}
    >
      <div className={styles.header} aria-hidden="true">
        <span>Name</span>
        <span>Key</span>
        <span>BPM</span>
        <span>Bars</span>
        <span>Role</span>
        <span>Instrument</span>
        <span>Style</span>
        <span>Quality</span>
        <span>Song</span>
        <span />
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
                  virtualRow.start - virtualizer.options.scrollMargin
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
                <MidiRow
                  item={row.item}
                  songNames={songNames}
                  onPatch={onPatch}
                  onRemove={onRemove}
                  onOpenDetail={onOpenDetail}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MidiList;
