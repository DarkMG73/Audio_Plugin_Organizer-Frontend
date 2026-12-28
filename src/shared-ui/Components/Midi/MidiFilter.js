import styles from './MidiFilter.module.css';
import {
  MIDI_BAR_OPTIONS,
  MIDI_INSTRUMENT_OPTIONS,
  MIDI_KEY_MODE_OPTIONS,
  MIDI_KEY_OPTIONS,
  MIDI_QUALITY_OPTIONS,
  MIDI_ROLE_OPTIONS,
  MIDI_STYLE_OPTIONS,
  MIDI_USAGE_OPTIONS,
} from '../../data/midiOptions';
import { displayMidiName } from '../../Hooks/midi/filterMidiList';

function topicChecked(filters, topic, value) {
  const selected =
    filters && Array.isArray(filters.filters[topic])
      ? filters.filters[topic]
      : [];
  return selected.some((item) => String(item) === String(value));
}

function topicCount(counts, topic, value) {
  if (!counts || !counts[topic]) return 0;
  return Number(counts[topic][value]) || 0;
}

function FilterTopic({ title, topic, options, filters, counts }) {
  const visible = (options || []).filter((option) => {
    const count = topicCount(counts, topic, option.value);
    return count > 0 || topicChecked(filters, topic, option.value);
  });
  if (visible.length === 0) return null;
  return (
    <details className={styles.topic} open>
      <summary>{title}</summary>
      <div className={styles.options}>
        {visible.map((option) => {
          const value = option.value;
          const count = topicCount(counts, topic, value);
          const label = displayMidiName(option.label || value);
          const id =
            'midi-filter-' + topic + '-' + String(value).replace(/\s+/g, '-');
          return (
            <label key={value} className={styles.option} htmlFor={id}>
              <input
                id={id}
                type="checkbox"
                aria-label={label}
                checked={topicChecked(filters, topic, value)}
                onChange={() => filters.toggleFilter(topic, value)}
              />
              <span>{label}</span>
              <span className={styles.optionCount} aria-hidden="true">
                {count}
              </span>
            </label>
          );
        })}
      </div>
    </details>
  );
}

function MidiFilter({ filters }) {
  if (!filters) return null;
  const facets = filters.facets || {};
  const counts = filters.counts || {};
  const styleOptions =
    facets.styles && facets.styles.length > 0
      ? mergeOptions(MIDI_STYLE_OPTIONS, facets.styles)
      : MIDI_STYLE_OPTIONS;
  const packOptions =
    facets.packs && facets.packs.length > 0 ? facets.packs : [];

  return (
    <div className={styles.wrap} data-testid="midi-filter">
      <h2 className={styles.title}>MIDI filters</h2>
      {filters.filtersOn && (
        <button
          type="button"
          className={styles.clear}
          onClick={filters.clearFilters}
        >
          Clear filters
        </button>
      )}
      <FilterTopic
        title="Quality"
        topic="quality"
        options={MIDI_QUALITY_OPTIONS}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Usage"
        topic="usage"
        options={MIDI_USAGE_OPTIONS}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Song"
        topic="song"
        options={facets.songs}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Role"
        topic="role"
        options={MIDI_ROLE_OPTIONS}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Instrument"
        topic="instrument"
        options={MIDI_INSTRUMENT_OPTIONS}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Key"
        topic="key"
        options={MIDI_KEY_OPTIONS}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Mode"
        topic="keyMode"
        options={MIDI_KEY_MODE_OPTIONS}
        filters={filters}
        counts={counts}
      />
      <div className={styles.topic}>
        <p className={styles.bpmLabel}>BPM</p>
        <div className={styles.bpmRow}>
          <label>
            Min
            <input
              type="number"
              min="1"
              max="400"
              inputMode="numeric"
              value={filters.bpmMin}
              onChange={(event) => filters.setBpmMin(event.target.value)}
              data-testid="midi-bpm-min"
            />
          </label>
          <label>
            Max
            <input
              type="number"
              min="1"
              max="400"
              inputMode="numeric"
              value={filters.bpmMax}
              onChange={(event) => filters.setBpmMax(event.target.value)}
              data-testid="midi-bpm-max"
            />
          </label>
        </div>
      </div>
      <FilterTopic
        title="Style"
        topic="style"
        options={styleOptions}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Pack"
        topic="pack"
        options={packOptions}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Time signature"
        topic="timeSignature"
        options={facets.timeSignatures}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Length"
        topic="bars"
        options={MIDI_BAR_OPTIONS}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Missing files"
        topic="missing"
        options={[{ value: 'missing', label: 'Missing on disk' }]}
        filters={filters}
        counts={counts}
      />
      <FilterTopic
        title="Favorite"
        topic="favorite"
        options={[{ value: 'favorite', label: 'Favorites' }]}
        filters={filters}
        counts={counts}
      />
    </div>
  );
}

function mergeOptions(canonical, extra) {
  const seen = new Set(canonical.map((item) => item.value));
  const merged = canonical.slice();
  extra.forEach((item) => {
    if (!item || !item.value || seen.has(item.value)) return;
    seen.add(item.value);
    merged.push(item);
  });
  return merged;
}

export default MidiFilter;
