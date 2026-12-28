import {
  dedupePluginHits,
  findLibraryMatch,
  formatLabels,
} from './pluginIdentity';

const ACCEPTED_FORMATS = ['vst', 'vst3', 'component', 'aaxplugin', 'clap'];

const EFFECT_RACK_ITEMS = [
  'Crystallizer',
  'Decapitator',
  'Devil-LocDelux',
  'EchoBoy',
  'EchoBoyJr',
  'FilterFreak',
  'FilterFreak2',
  'MicroShift',
  'PanMan',
  'PhaseMistress',
  'PrimalTap',
  'Radiator',
  'Sie-Q',
];

const isWaveShell = (name) =>
  String(name || '')
    .toLowerCase()
    .replace(/[\s_-]/g, '')
    .includes('waveshell');

const hasAcceptedFormat = (hit) => {
  if (!hit) return false;
  const formats = []
    .concat(hit.format || [], hit.formats || [])
    .map((item) => String(item || '').toLowerCase());
  return formats.some((item) => ACCEPTED_FORMATS.includes(item));
};

export const scanRowId = (hit) =>
  [
    hit && hit.bundleId ? hit.bundleId : '',
    hit && hit.path ? hit.path : '',
    hit && hit.name ? hit.name : '',
    Array.isArray(hit && hit.formats) ? hit.formats.join(',') : '',
  ].join('|');

export function prepareScanHits(plugins) {
  const accepted = [];
  let wavesDetected = false;
  (plugins || []).forEach((hit) => {
    if (!hit || !hasAcceptedFormat(hit)) return;
    if (isWaveShell(hit.name)) {
      wavesDetected = true;
      return;
    }
    if (String(hit.name) === 'EffectRack') {
      EFFECT_RACK_ITEMS.forEach((name) => {
        accepted.push({
          name,
          format: hit.format,
          formats: hit.formats,
          company: 'Sound Toys',
          metadataSource: 'filename',
        });
      });
    }
    accepted.push(hit);
  });
  return { hits: dedupePluginHits(accepted), wavesDetected };
}

export function classifyScanHits({
  hits,
  libraryTools,
  masterTools,
  ignoredPlugins,
} = {}) {
  const ignored = new Set((ignoredPlugins || []).map((name) => String(name)));
  const rows = (hits || []).map((hit) => {
    const libraryMatch = findLibraryMatch(hit, libraryTools);
    const catalogMatch = libraryMatch
      ? null
      : findLibraryMatch(hit, masterTools);
    let status = 'new';
    if (libraryMatch) status = 'inLibrary';
    else if (catalogMatch) status = 'inCatalog';
    const name = hit && hit.name ? String(hit.name) : '';
    return {
      id: scanRowId(hit),
      hit,
      status,
      libraryMatch,
      catalogMatch,
      ignored: Boolean(name && ignored.has(name)),
      formatLabel: formatLabels(hit),
    };
  });

  const addable = rows.filter(
    (row) => row.status !== 'inLibrary' && !row.ignored,
  );
  return {
    rows,
    summary: {
      newCount: addable.length,
      inLibraryCount: rows.filter((row) => row.status === 'inLibrary').length,
      inCatalogCount: addable.filter((row) => row.status === 'inCatalog')
        .length,
      unmatchedCount: addable.filter((row) => row.status === 'new').length,
      ignoredCount: rows.filter((row) => row.ignored).length,
    },
  };
}

export function toolsMapFromList(items) {
  const map = {};
  (items || []).forEach((tool, index) => {
    if (!tool || tool._id === 'error') return;
    const id = tool._id || tool.identifier || 'item-' + index;
    map[id] = tool;
  });
  return map;
}

export { EFFECT_RACK_ITEMS, ACCEPTED_FORMATS };
