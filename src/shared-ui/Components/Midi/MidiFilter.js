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

function topicChecked(filters, topic, value) {
  const selected = filters && Array.isArray(filters.filters[topic])
    ? filters.filters[topic]
    : [];
  return selected.some((item) => String(item) === String(value));
}

function FilterTopic({ title, topic, options, filters }) {
  if (!options || options.length === 0) return null;
  return (
    <details className={styles.topic} open>
      <summary>{title}</summary>
      <div className={styles.options}>
        {options.map((option) => {
          const value = option.value;
          const id = `midi-filter-${topic}-${String(value).replace(/\s+/g, '-')}`;
          return (
            <label key={value} className={styles.option} htmlFor={id}>
              <input
                id={id}
                type="checkbox"
                checked={topicChecked(filters, topic, value)}
                onChange={() => filters.toggleFilter(topic, value)}
              />
              {option.label}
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
  const styleOptions =
    facets.styles && facets.styles.length > 0
      ? mergeOptions(MIDI_STYLE_OPTIONS, facets.styles)
      : MIDI_STYLE_OPTIONS;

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
      />
      <FilterTopic
        title="Usage"
        topic="usage"
        options={MIDI_USAGE_OPTIONS}
        filters={filters}
      />
      <FilterTopic
        title="Song"
        topic="song"
        options={facets.songs}
        filters={filters}
      />
      <FilterTopic
        title="Role"
        topic="role"
        options={MIDI_ROLE_OPTIONS}
        filters={filters}
      />
      <FilterTopic
        title="Instrument"
        topic="instrument"
        options={MIDI_INSTRUMENT_OPTIONS}
        filters={filters}
      />
      <FilterTopic
        title="Key"
        topic="key"
        options={MIDI_KEY_OPTIONS}
        filters={filters}
      />
      <FilterTopic
        title="Mode"
        topic="keyMode"
        options={MIDI_KEY_MODE_OPTIONS}
        filters={filters}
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
      />
      <FilterTopic
        title="Pack"
        topic="pack"
        options={facets.packs}
        filters={filters}
      />
      <FilterTopic
        title="Time signature"
        topic="timeSignature"
        options={facets.timeSignatures}
        filters={filters}
      />
      <FilterTopic
        title="Length"
        topic="bars"
        options={MIDI_BAR_OPTIONS}
        filters={filters}
      />
      <FilterTopic
        title="Missing files"
        topic="missing"
        options={[{ value: 'missing', label: 'Missing on disk' }]}
        filters={filters}
      />
      <FilterTopic
        title="Favorite"
        topic="favorite"
        options={[{ value: 'favorite', label: 'Favorites' }]}
        filters={filters}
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
