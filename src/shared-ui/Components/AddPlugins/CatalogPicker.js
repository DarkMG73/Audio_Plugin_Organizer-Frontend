import { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useVirtualizer } from '@tanstack/react-virtual';
import styles from './CatalogPicker.module.css';
import ToolRow from '../ToolsRows/ToolRow/ToolRow';
import BarLoader from '../../UI/Loaders/BarLoader/BarLoader';
import {
  getData,
  listPluginsFromResponse,
  saveManyPlugins,
} from '../../storage/audioToolsDB';
import { findLibraryMatch } from '../../Hooks/pluginIdentity';
import GatherToolData from '../../Hooks/GatherToolData';
import useRunGatherToolData from '../../Hooks/useRunGatherToolData';
import {
  getPluginListColumnCount,
  getPluginRowEstimate,
  getToolsForVirtualRow,
  getVirtualRowCount,
} from '../ToolsRows/VirtualizedToolList/pluginListVirtualization';

export function catalogToolId(tool) {
  if (!tool) return '';
  return String(tool._id || tool.identifier || tool.masterLibraryID || tool.name);
}

function catalogToolForSave(tool) {
  const copy = { ...tool };
  if (copy._id) {
    copy.masterLibraryID = copy.masterLibraryID || String(copy._id);
    delete copy._id;
  }
  delete copy.dbID;
  delete copy.userId;
  delete copy.library;
  return copy;
}

const CatalogPicker = () => {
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
  const scrollerRef = useRef(null);
  const [scrollerWidth, setScrollerWidth] = useState(720);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    getData(null)
      .then((data) => {
        if (cancelled) return;
        const items = listPluginsFromResponse(data).filter(
          (tool) => tool && tool._id !== 'error',
        );
        items.sort((a, b) =>
          String(a.name || '').localeCompare(String(b.name || ''), undefined, {
            sensitivity: 'base',
          }),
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
  }, [status]);

  const visibleTools = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tools.filter((tool) => {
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
  }, [allTools, hideOwned, query, tools]);

  const sortedTools = useMemo(
    () => visibleTools.map((tool) => [catalogToolId(tool), tool.name]),
    [visibleTools],
  );
  const toolsById = useMemo(() => {
    const map = {};
    visibleTools.forEach((tool) => {
      map[catalogToolId(tool)] = tool;
    });
    return map;
  }, [visibleTools]);

  const columns = getPluginListColumnCount(scrollerWidth, 'essentials');
  const rowCount = getVirtualRowCount(sortedTools.length, columns);
  const rowHeight = getPluginRowEstimate('essentials', false);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollerRef.current,
    estimateSize: () => rowHeight,
    overscan: 4,
  });

  const toggle = (id, owned) => {
    if (owned) return;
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
          <BarLoader />
          <p>Loading the catalog…</p>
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
        <div
          ref={scrollerRef}
          className={styles.scroller}
          data-testid="catalog-scroller"
        >
          <div
            className={styles.virtual}
            style={{ height: virtualizer.getTotalSize() }}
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
                  className={styles.virtualRow}
                  style={{
                    transform: 'translateY(' + virtualRow.start + 'px)',
                    gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))',
                  }}
                >
                  {rowTools.map(([id]) => {
                    const tool = toolsById[id];
                    if (!tool) return null;
                    const owned = Boolean(findLibraryMatch(tool, allTools));
                    const selected = selectedIds.includes(id);
                    return (
                      <div
                        key={id}
                        className={
                          styles.card +
                          (selected ? ' ' + styles.cardOn : '') +
                          (owned ? ' ' + styles.cardOwned : '')
                        }
                      >
                        <label className={styles.pick}>
                          <input
                            type="checkbox"
                            checked={selected}
                            disabled={owned}
                            onChange={() => toggle(id, owned)}
                            aria-label={'Select ' + (tool.name || 'plugin')}
                          />
                          {owned ? 'In library' : 'Add'}
                        </label>
                        <ToolRow
                          tool={tool}
                          keyOne={id}
                          displayFormat="essentials"
                          openAll={false}
                          readOnly
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default CatalogPicker;
