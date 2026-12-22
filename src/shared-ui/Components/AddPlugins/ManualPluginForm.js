import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import styles from './ManualPluginForm.module.css';
import topicOptions from '../../data/topicOptions';
import { saveManyPlugins } from '../../storage/audioToolsDB';
import GatherToolData from '../../Hooks/GatherToolData';
import useRunGatherToolData from '../../Hooks/useRunGatherToolData';
import { authActions } from '../../store/authSlice';

export function groupFunctionOptions(options) {
  const groups = [];
  let current = { id: 'general', title: 'Functions', items: [] };
  (options || []).forEach((option) => {
    const raw = String(option || '');
    if (raw.toUpperCase().startsWith('SPACER-')) {
      if (current.items.length > 0) groups.push(current);
      const title = raw.includes('~')
        ? raw.split('~')[1].trim()
        : raw.replace(/^SPACER-/i, '').trim();
      current = {
        id: title.replace(/\s+/g, ''),
        title: title || 'Functions',
        items: [],
      };
      return;
    }
    const name = raw.includes('~') ? raw.split('~')[1].trim() : raw.trim();
    if (!name) return;
    current.items.push(name);
  });
  if (current.items.length > 0) groups.push(current);
  return groups;
}

const emptyForm = () => ({
  name: '',
  company: '',
  status: 'Active',
  functions: [],
  color: [],
  precision: [],
  rating: '3',
  favorite: 'false',
  oversampling: 'false',
  productURL: '',
  photoURL: '',
  notes: '',
});

function toggleValue(list, value) {
  if (list.includes(value)) return list.filter((item) => item !== value);
  return list.concat(value);
}

function ChipGroup({ legend, items, values, onToggle, tone, layout }) {
  return (
    <fieldset
      className={
        styles.chipGroup +
        (layout === 'grid' ? ' ' + styles.chipGroupGrid : '')
      }
      data-tone={tone || legend}
    >
      {legend ? <legend>{legend}</legend> : null}
      <div className={layout === 'grid' ? styles.chipGrid : styles.chips}>
        {items.map((item) => {
          const on = values.includes(item);
          return (
            <label
              key={item}
              className={styles.chip + (on ? ' ' + styles.chipOn : '')}
            >
              <input
                type="checkbox"
                checked={on}
                onChange={() => onToggle(item)}
              />
              {item}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const ManualPluginForm = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const toolsMetadata = useSelector((state) => state.toolsData.toolsMetadata);
  const runGatherToolData = useRunGatherToolData();
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedName, setSavedName] = useState('');

  const functionGroups = useMemo(
    () => groupFunctionOptions(topicOptions.functions),
    [],
  );
  const companyOptions = toolsMetadata && Array.isArray(toolsMetadata.company)
    ? toolsMetadata.company
    : topicOptions.company;

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setSavedName('');
    setError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setError('Name is required.');
      return;
    }
    if (!user) {
      dispatch(authActions.openLoginPanel());
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      name,
      company: form.company.trim(),
      status: form.status,
      functions: form.functions,
      color: form.color,
      precision: form.precision,
      rating: form.rating,
      favorite: form.favorite,
      oversampling: form.oversampling,
      productURL: form.productURL.trim(),
      photoURL: form.photoURL.trim(),
      notes: form.notes.trim(),
      masterLibraryID: name.toLowerCase().replaceAll(' ', ''),
    };
    Promise.resolve(saveManyPlugins({ user, theData: [payload] }))
      .then((res) => {
        if (res && res.status && res.status < 300) {
          setSavedName(name);
          setForm(emptyForm());
          runGatherToolData(user, () => {}, GatherToolData);
          return;
        }
        setError('Could not save this plugin. Try again.');
      })
      .catch(() => {
        setError('Could not save this plugin. Try again.');
      })
      .finally(() => setSaving(false));
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <section className={styles.section}>
        <h3>Identity</h3>
        <label className={styles.field}>
          <span>Name</span>
          <input
            type="text"
            value={form.name}
            onChange={(event) => setField('name', event.target.value)}
            required
            autoComplete="off"
          />
        </label>
        <div className={styles.row2}>
          <label className={styles.field}>
            <span>Company</span>
            <input
              type="text"
              list="apo-manual-companies"
              value={form.company}
              onChange={(event) => setField('company', event.target.value)}
              autoComplete="off"
            />
            <datalist id="apo-manual-companies">
              {companyOptions.map((company) => (
                <option key={company} value={company} />
              ))}
            </datalist>
          </label>
          <label className={styles.field}>
            <span>Status</span>
            <select
              value={form.status}
              onChange={(event) => setField('status', event.target.value)}
            >
              {topicOptions.status.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className={styles.section}>
        <h3>Functions</h3>
        <p className={styles.hint}>
          Tap every role this plugin plays. Groups keep the long list readable.
        </p>
        {functionGroups.map((group) => (
          <ChipGroup
            key={group.id}
            legend={group.title}
            items={group.items}
            values={form.functions}
            onToggle={(item) => setField('functions', toggleValue(form.functions, item))}
            tone={group.id}
            layout="grid"
          />
        ))}
      </section>

      <section className={styles.section}>
        <h3>Character</h3>
        <ChipGroup
          legend="Color"
          items={topicOptions.color}
          values={form.color}
          onToggle={(item) => setField('color', toggleValue(form.color, item))}
          tone="Color"
        />
        <ChipGroup
          legend="Precision"
          items={topicOptions.precision}
          values={form.precision}
          onToggle={(item) =>
            setField('precision', toggleValue(form.precision, item))
          }
          tone="Precision"
        />
      </section>

      <section className={styles.section}>
        <h3>Studio</h3>
        <div className={styles.row3}>
          <fieldset className={styles.choiceRow}>
            <legend>Rating</legend>
            {['1', '2', '3', '4', '5'].map((value) => (
              <label key={value} className={styles.choice}>
                <input
                  type="radio"
                  name="manual-rating"
                  value={value}
                  checked={form.rating === value}
                  onChange={() => setField('rating', value)}
                />
                {value}
              </label>
            ))}
          </fieldset>
          <fieldset className={styles.choiceRow}>
            <legend>Favorite</legend>
            {['true', 'false'].map((value) => (
              <label key={value} className={styles.choice}>
                <input
                  type="radio"
                  name="manual-favorite"
                  value={value}
                  checked={form.favorite === value}
                  onChange={() => setField('favorite', value)}
                />
                {value === 'true' ? 'Yes' : 'No'}
              </label>
            ))}
          </fieldset>
          <fieldset className={styles.choiceRow}>
            <legend>Oversampling</legend>
            {['true', 'false'].map((value) => (
              <label key={value} className={styles.choice}>
                <input
                  type="radio"
                  name="manual-oversampling"
                  value={value}
                  checked={form.oversampling === value}
                  onChange={() => setField('oversampling', value)}
                />
                {value === 'true' ? 'Yes' : 'No'}
              </label>
            ))}
          </fieldset>
        </div>
      </section>

      <section className={styles.section}>
        <h3>Links</h3>
        <label className={styles.field}>
          <span>Product page</span>
          <input
            type="url"
            value={form.productURL}
            onChange={(event) => setField('productURL', event.target.value)}
            placeholder="https://"
          />
        </label>
        <label className={styles.field}>
          <span>Photo URL</span>
          <input
            type="url"
            value={form.photoURL}
            onChange={(event) => setField('photoURL', event.target.value)}
            placeholder="https://"
          />
        </label>
      </section>

      <section className={styles.section}>
        <h3>Notes</h3>
        <label className={styles.field}>
          <span className={styles.srOnly}>Notes</span>
          <textarea
            rows={4}
            value={form.notes}
            onChange={(event) => setField('notes', event.target.value)}
          />
        </label>
      </section>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {savedName && (
        <p className={styles.success} role="status">
          Saved {savedName} to My library.
        </p>
      )}
      <button type="submit" className={styles.save} disabled={saving}>
        {saving ? 'Saving…' : 'Save plugin'}
      </button>
    </form>
  );
};

export default ManualPluginForm;
