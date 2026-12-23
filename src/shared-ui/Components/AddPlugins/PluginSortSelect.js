import styles from './PluginSortSelect.module.css';
import {
  CATALOG_SORT_OPTIONS,
  THIS_MAC_SORT_OPTIONS,
  normalizePluginSort,
} from './pluginSort';

const PluginSortSelect = ({
  value,
  onChange,
  includeNewFirst = false,
}) => {
  const options = includeNewFirst ? THIS_MAC_SORT_OPTIONS : CATALOG_SORT_OPTIONS;
  const current = normalizePluginSort(value, { allowNewFirst: includeNewFirst });

  return (
    <label className={styles.sort}>
      <span className={styles.label}>Sort</span>
      <select
        className={styles.select}
        value={current}
        aria-label="Sort plugins"
        data-testid="plugin-sort"
        onChange={(event) =>
          onChange &&
          onChange(
            normalizePluginSort(event.target.value, {
              allowNewFirst: includeNewFirst,
            }),
          )
        }
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
};

export default PluginSortSelect;
