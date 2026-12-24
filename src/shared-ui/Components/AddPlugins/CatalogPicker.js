import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import styles from './CatalogPicker.module.css';
import BarLoader from '../../UI/Loaders/BarLoader/BarLoader';
import {
  getData,
  listPluginsFromResponse,
  saveManyPlugins,
} from '../../storage/audioToolsDB';
import { findLibraryMatch } from '../../Hooks/pluginIdentity';
import { preferHttpsUrl } from '../../Hooks/utility';
import GatherToolData from '../../Hooks/GatherToolData';
import useRunGatherToolData from '../../Hooks/useRunGatherToolData';
import { normalizePickerLayout } from './pickerLayout';
import PickerLayoutToggle from './PickerLayoutToggle';
import PickerCardGrid from './PickerCardGrid';
import PickerDenseList from './PickerDenseList';
import PluginSortSelect from './PluginSortSelect';
import { DEFAULT_PLUGIN_SORT, sortPlugins } from './pluginSort';

export function catalogToolId(tool) {
  if (!tool) return '';
  return String(tool._id || tool.identifier || tool.masterLibraryID || tool.name);
}

function catalogToolForDisplay(tool) {
  const copy = { ...tool };
  delete copy.status;
  return copy;
}

function catalogToolForSave(tool) {
  const copy = catalogToolForDisplay(tool);
  if (copy._id) {
    copy.masterLibraryID = copy.masterLibraryID || String(copy._id);
    delete copy._id;
  }
  delete copy.dbID;
  delete copy.userId;
  delete copy.library;
  return copy;
}

const CatalogPicker = ({ layout = 'cards', onLayoutChange }) => {
  const user = useSelector((state) => state.auth.user);
  const allTools = useSelector((state) => state.toolsData.allTools);
  const runGatherToolData = useRunGatherToolData();
  const [status, setStatus] = useState('loading');
  const [tools, setTools] = useState([]);
  const [query, setQuery] = useState('');
  const [hideOwned, setHideOwned] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [sort, setSort] = useState(DEFAULT_PLUGIN_SORT);
  const pickerLayout = normalizePickerLayout(layout);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    getData(null)
      .then((data) => {
        if (cancelled) return;
        const items = listPluginsFromResponse(data).filter(
          (tool) => tool && tool._id !== 'error',
        );
        setTools(items);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleTools = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = tools.filter((tool) => {
      const owned = Boolean(findLibraryMatch(tool, allTools));
      if (hideOwned && owned) return false;
      if (!needle) return true;
      const hay = [tool.name, tool.company]
        .concat(Array.isArray(tool.functions) ? tool.functions : [])
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(needle);
    });
    return sortPlugins(filtered, sort);
  }, [allTools, hideOwned, query, sort, tools]);

  const toolsById = useMemo(() => {
    const map = {};
    visibleTools.forEach((tool) => {
      map[catalogToolId(tool)] = tool;
    });
    return map;
  }, [visibleTools]);

  const toggle = (id) => {
    const tool = toolsById[id] || tools.find((item) => catalogToolId(item) === id);
    if (tool && findLibraryMatch(tool, allTools)) return;
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.concat(id),
    );
  };

  const selectVisible = () => {
    const ids = visibleTools
      .filter((tool) => !findLibraryMatch(tool, allTools))
      .map(catalogToolId);
    setSelectedIds(ids);
  };

  const addSelected = () => {
    if (!user || selectedIds.length === 0) return;
    const payload = selectedIds
      .map((id) => toolsById[id] || tools.find((tool) => catalogToolId(tool) === id))
      .filter(Boolean)
      .filter((tool) => !findLibraryMatch(tool, allTools))
      .map(catalogToolForSave);
    if (payload.length === 0) return;
    setSaving(true);
    setMessage('');
    Promise.resolve(saveManyPlugins({ user, theData: payload }))
      .then((res) => {
        if (res && res.status && res.status < 300) {
          setMessage('Added ' + payload.length + ' to My library.');
          setSelectedIds([]);
          runGatherToolData(user, () => {}, GatherToolData);
          return;
        }
        setMessage('Could not add those plugins. Try again.');
      })
      .catch(() => {
        setMessage('Could not add those plugins. Try again.');
      })
      .finally(() => setSaving(false));
  };

  const pickItems = visibleTools.map((tool) => {
    const id = catalogToolId(tool);
    const owned = Boolean(findLibraryMatch(tool, allTools));
    const photo = tool.photoURL ? preferHttpsUrl(tool.photoURL) : '';
    return {
      id,
      tool: catalogToolForDisplay(tool),
      name: tool.name || 'Untitled',
      company: tool.company || '',
      sub: '',
      thumbSrc: photo,
      selected: selectedIds.includes(id),
      disabled: owned,
      muted: owned,
      overlayLabel: owned ? 'In library' : 'Add',
      badge: owned ? 'In library' : '',
      badgeKind: owned ? 'inLibrary' : '',
    };
  });

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <input
          className={styles.search}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search the catalog"
          aria-label="Search the catalog"
        />
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={hideOwned}
            onChange={(event) => setHideOwned(event.target.checked)}
          />
          Hide plugins I already have
        </label>
        <PluginSortSelect value={sort} onChange={setSort} />
        <PickerLayoutToggle value={pickerLayout} onChange={onLayoutChange} />
      </div>
      <div className={styles.actions}>
        <button type="button" onClick={selectVisible}>
          Select visible
        </button>
        <button type="button" onClick={() => setSelectedIds([])}>
          Clear
        </button>
        <button
          type="button"
          className={styles.addBtn}
          onClick={addSelected}
          disabled={saving || selectedIds.length === 0}
        >
          {saving ? 'Adding…' : 'Add selected'}
        </button>
        <span className={styles.count}>
          {visibleTools.length} shown
          {selectedIds.length > 0 ? ' · ' + selectedIds.length + ' selected' : ''}
        </span>
      </div>
      {message && (
        <p className={styles.message} role="status">
          {message}
        </p>
      )}
      {status === 'loading' && (
        <div data-testid="catalog-loading">
          <p>Loading the catalog…</p>
          <BarLoader />
        </div>
      )}
      {status === 'error' && (
        <p className={styles.message} role="alert">
          Could not load the catalog.
        </p>
      )}
      {status === 'ready' && visibleTools.length === 0 && (
        <p className={styles.empty}>No plugins match this search.</p>
      )}
      {status === 'ready' && visibleTools.length > 0 && (
        <div className={styles.results}>
          {pickerLayout === 'list' ? (
            <PickerDenseList items={pickItems} onToggle={toggle} />
          ) : (
            <PickerCardGrid items={pickItems} onToggle={toggle} />
          )}
        </div>
      )}
    </div>
  );
};

export default CatalogPicker;
