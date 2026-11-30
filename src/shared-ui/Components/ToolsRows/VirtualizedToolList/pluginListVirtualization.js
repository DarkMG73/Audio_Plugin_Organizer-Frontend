import { isGridLayout, normalizeDisplayFormat } from '../pluginListLayouts';

export const PLUGIN_GRID_COLUMNS = 4;
export const PLUGIN_GRID_STACK_MAX_WIDTH = 419;
export const PLUGIN_GRID_GAP = '0.75rem';

const ROW_HEIGHT_ESTIMATES = {
  essentials: { collapsed: 264, expanded: 264 },
  full: { collapsed: 520, expanded: 520 },
  list: { collapsed: 64, expanded: 64 },
  compact: { collapsed: 42, expanded: 42 },
};

export function getPluginListColumnCount(containerWidth, displayFormat) {
  if (!isGridLayout(displayFormat)) return 1;
  const id = normalizeDisplayFormat(displayFormat);
  const width = Number(containerWidth) || 0;
  if (id === 'full') {
    if (width >= 1000) return 3;
    if (width >= 640) return 2;
    return 1;
  }
  if (width >= 1200) return 4;
  if (width >= 700) return 3;
  if (width >= 420) return 2;
  return 1;
}

export function getPluginRowEstimate(displayFormat, openAll) {
  const id = normalizeDisplayFormat(displayFormat);
  const pair = ROW_HEIGHT_ESTIMATES[id] || ROW_HEIGHT_ESTIMATES.essentials;
  return openAll ? pair.expanded : pair.collapsed;
}

export function getVirtualRowCount(itemCount, columns) {
  const cols = Math.max(1, columns || 1);
  if (!itemCount || itemCount <= 0) return 0;
  return Math.ceil(itemCount / cols);
}

export function getToolsForVirtualRow(sortedTools, rowIndex, columns) {
  const cols = Math.max(1, columns || 1);
  const start = rowIndex * cols;
  if (!Array.isArray(sortedTools) || start >= sortedTools.length) return [];
  return sortedTools.slice(start, start + cols);
}

export function toolRowPropsAreEqual(prevProps, nextProps) {
  return (
    prevProps.keyOne === nextProps.keyOne &&
    prevProps.openAll === nextProps.openAll &&
    prevProps.tool === nextProps.tool &&
    prevProps.isEditing === nextProps.isEditing &&
    prevProps.onEditTool === nextProps.onEditTool &&
    prevProps.onViewTool === nextProps.onViewTool &&
    prevProps.displayFormat === nextProps.displayFormat &&
    prevProps.onCardToggle === nextProps.onCardToggle
  );
}
