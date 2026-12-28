import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import ToolRow from '../ToolRow/ToolRow';
import styles from './VirtualizedToolList.module.css';
import {
  PLUGIN_GRID_GAP,
  getPluginListColumnCount,
  getPluginRowEstimate,
  getToolsForVirtualRow,
  getVirtualRowCount,
} from './pluginListVirtualization';
import { normalizeDisplayFormat } from '../pluginListLayouts';

function fallbackWidth() {
  return typeof window === 'undefined' ? 1200 : window.innerWidth;
}

function readListWidth(element) {
  if (!element || element.clientWidth <= 0) return fallbackWidth();
  return element.clientWidth;
}

function VirtualizedToolList({
  sortedTools,
  toolsById,
  displayFormat,
  openAll,
  onEditTool,
  onViewTool,
  editingToolId,
}) {
  const listRef = useRef(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  const [containerWidth, setContainerWidth] = useState(() =>
    typeof window === 'undefined' ? 1200 : window.innerWidth,
  );
  const layout = normalizeDisplayFormat(displayFormat);
  const columns = getPluginListColumnCount(containerWidth, layout);
  const rowCount = getVirtualRowCount(sortedTools.length, columns);

  useLayoutEffect(() => {
    const element = listRef.current;
    if (!element) return undefined;

    const update = () => {
      const parent = element.parentElement;
      const parentWidth = parent ? parent.getBoundingClientRect().width : 0;
      const listWidth = element.getBoundingClientRect().width;
      let nextWidth = readListWidth(element);
      if (parentWidth > 0) nextWidth = parentWidth;
      else if (listWidth > 0) nextWidth = listWidth;
      const rounded = Math.round(nextWidth);
      const nextMargin = element.offsetTop;
      setContainerWidth((prev) => (prev === rounded ? prev : rounded));
      setScrollMargin((prev) => (prev === nextMargin ? prev : nextMargin));
    };

    update();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }

    let frame = null;
    const scheduleUpdate = () => {
      if (frame != null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        update();
      });
    };
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (frame != null) cancelAnimationFrame(frame);
    };
  }, [sortedTools.length, layout, openAll]);

  const estimateSize = useCallback(
    () => getPluginRowEstimate(layout, openAll),
    [layout, openAll],
  );

  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize,
    overscan: 4,
    scrollMargin,
    getItemKey: (index) => {
      const first = sortedTools[index * columns];
      return first ? `${columns}:${first[0]}` : index;
    },
  });

  const handleCardToggle = useCallback(() => {
    const remesure = () => virtualizer.measure();
    requestAnimationFrame(() => {
      remesure();
      requestAnimationFrame(remesure);
    });
  }, [virtualizer]);

  useLayoutEffect(() => {
    virtualizer.measure();
  }, [layout, openAll, columns, sortedTools.length]);

  return (
    <div
      ref={listRef}
      className={`${styles['virtual-list']} virtualized-plugin-list`}
      data-testid="virtualized-plugin-list"
      data-columns={columns}
      data-display-format={layout}
      style={{
        '--plugin-columns': String(columns),
        '--plugin-grid-gap': PLUGIN_GRID_GAP,
      }}
    >
      <div
        className={styles['virtual-list-inner']}
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const rowTools = getToolsForVirtualRow(
            sortedTools,
            virtualRow.index,
            columns,
          );
          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              className={styles['virtual-row']}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                transform: `translateY(${
                  virtualRow.start - virtualizer.options.scrollMargin
                }px)`,
              }}
            >
              {rowTools.map(([key]) => (
                <ToolRow
                  key={key}
                  tool={toolsById[key]}
                  keyOne={key}
                  openAll={openAll}
                  displayFormat={layout}
                  onEditTool={onEditTool}
                  onViewTool={onViewTool}
                  onCardToggle={handleCardToggle}
                  isEditing={editingToolId === key}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default VirtualizedToolList;
