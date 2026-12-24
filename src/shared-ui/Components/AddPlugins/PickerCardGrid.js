import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import styles from './PickerViews.module.css';
import ToolRow from '../ToolsRows/ToolRow/ToolRow';
import {
  getPluginListColumnCount,
  getToolsForVirtualRow,
  getVirtualRowCount,
} from '../ToolsRows/VirtualizedToolList/pluginListVirtualization';

const PICKER_CARD_ROW_ESTIMATE = 268;

const PickerCardGrid = ({ items, onToggle }) => {
  const scrollerRef = useRef(null);
  const [scrollerWidth, setScrollerWidth] = useState(720);
  const sortedItems = items.map((item) => [item.id, item]);
  const itemsById = {};
  items.forEach((item) => {
    itemsById[item.id] = item;
  });

  useEffect(() => {
    const element = scrollerRef.current;
    if (!element) return undefined;
    const update = () => {
      const width = Math.round(element.clientWidth || 720);
      setScrollerWidth((prev) => (prev === width ? prev : width));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [items.length]);

  const columns = getPluginListColumnCount(scrollerWidth, 'essentials');
  const rowCount = getVirtualRowCount(sortedItems.length, columns);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollerRef.current,
    estimateSize: () => PICKER_CARD_ROW_ESTIMATE,
    overscan: 4,
    getItemKey: (index) => {
      const first = sortedItems[index * columns];
      return first ? columns + ':' + first[0] : index;
    },
  });

  useLayoutEffect(() => {
    virtualizer.measure();
  }, [columns, rowCount]);

  return (
    <div
      ref={scrollerRef}
      className={styles.scroller}
      data-testid="picker-cards"
    >
      <div
        className={styles.virtual}
        style={{ height: virtualizer.getTotalSize() }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const rowItems = getToolsForVirtualRow(
            sortedItems,
            virtualRow.index,
            columns,
          );
          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              className={styles.virtualRow}
              style={{
                transform: 'translateY(' + virtualRow.start + 'px)',
                gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))',
              }}
            >
              {rowItems.map(([id]) => {
                const item = itemsById[id];
                if (!item) return null;
                return (
                  <div
                    key={id}
                    className={
                      styles.card +
                      (item.selected ? ' ' + styles.cardOn : '') +
                      (item.muted ? ' ' + styles.cardMuted : '')
                    }
                  >
                    <ToolRow
                      tool={item.tool}
                      keyOne={id}
                      displayFormat="essentials"
                      openAll={false}
                      readOnly
                      showCompanyAbovePhoto
                      cardTopRow={
                        <div className={styles.cardTopRow}>
                          <label className={styles.pick}>
                            <input
                              type="checkbox"
                              checked={item.selected}
                              disabled={item.disabled}
                              onChange={() => onToggle(id)}
                              aria-label={
                                'Add ' +
                                (item.tool && item.tool.name
                                  ? item.tool.name
                                  : 'plugin') +
                                ' to My library'
                              }
                            />
                            {item.overlayLabel}
                            {item.badge &&
                            item.badge !== item.overlayLabel ? (
                              <span className={styles.cardBadge}>
                                · {item.badge}
                              </span>
                            ) : null}
                          </label>
                          {item.extra && (
                            <button
                              type="button"
                              className={styles.cardExtra}
                              onClick={item.extra.onClick}
                            >
                              {item.extra.label}
                            </button>
                          )}
                        </div>
                      }
                    />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PickerCardGrid;
