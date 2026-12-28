export const SORT_NAME_AZ = 'name-asc';
export const SORT_NAME_ZA = 'name-desc';
export const SORT_COMPANY_AZ = 'company-asc';
export const SORT_COMPANY_ZA = 'company-desc';
export const SORT_NEW_FIRST = 'new-first';

export const DEFAULT_PLUGIN_SORT = SORT_NAME_AZ;

export const CATALOG_SORT_OPTIONS = [
  { id: SORT_NAME_AZ, label: 'Name A–Z' },
  { id: SORT_NAME_ZA, label: 'Name Z–A' },
  { id: SORT_COMPANY_AZ, label: 'Company A–Z' },
  { id: SORT_COMPANY_ZA, label: 'Company Z–A' },
];

export const THIS_MAC_SORT_OPTIONS = CATALOG_SORT_OPTIONS.concat([
  { id: SORT_NEW_FIRST, label: 'New first' },
]);

const NEW_FIRST_RANK = {
  new: 0,
  inCatalog: 1,
  inLibrary: 2,
};

function compareText(a, b) {
  return String(a || '').localeCompare(String(b || ''), undefined, {
    sensitivity: 'base',
  });
}

export function pluginSortName(item) {
  if (!item) return '';
  if (item.name) return item.name;
  if (item.hit && item.hit.name) return item.hit.name;
  if (item.tool && item.tool.name) return item.tool.name;
  return '';
}

export function pluginSortCompany(item) {
  if (!item) return '';
  if (item.company) return item.company;
  if (item.hit && item.hit.company) return item.hit.company;
  if (item.tool && item.tool.company) return item.tool.company;
  return '';
}

export function normalizePluginSort(value, { allowNewFirst = false } = {}) {
  if (value === SORT_NAME_ZA) return SORT_NAME_ZA;
  if (value === SORT_COMPANY_AZ) return SORT_COMPANY_AZ;
  if (value === SORT_COMPANY_ZA) return SORT_COMPANY_ZA;
  if (allowNewFirst && value === SORT_NEW_FIRST) return SORT_NEW_FIRST;
  return DEFAULT_PLUGIN_SORT;
}

export function sortPlugins(items, sortId, { allowNewFirst = false } = {}) {
  const list = Array.isArray(items) ? items.slice() : [];
  const id = normalizePluginSort(sortId, { allowNewFirst });
  list.sort((a, b) => {
    if (id === SORT_NEW_FIRST) {
      const rankA = a && a.ignored ? 3 : NEW_FIRST_RANK[a && a.status] ?? 4;
      const rankB = b && b.ignored ? 3 : NEW_FIRST_RANK[b && b.status] ?? 4;
      if (rankA !== rankB) return rankA - rankB;
      return compareText(pluginSortName(a), pluginSortName(b));
    }
    if (id === SORT_NAME_ZA) {
      return compareText(pluginSortName(b), pluginSortName(a));
    }
    if (id === SORT_COMPANY_AZ) {
      const company = compareText(pluginSortCompany(a), pluginSortCompany(b));
      return company || compareText(pluginSortName(a), pluginSortName(b));
    }
    if (id === SORT_COMPANY_ZA) {
      const company = compareText(pluginSortCompany(b), pluginSortCompany(a));
      return company || compareText(pluginSortName(a), pluginSortName(b));
    }
    return compareText(pluginSortName(a), pluginSortName(b));
  });
  return list;
}
