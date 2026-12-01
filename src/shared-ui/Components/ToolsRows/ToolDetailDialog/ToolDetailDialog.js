import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import styles from './ToolDetailDialog.module.css';
import { isValidHttpUrl, preferHttpsUrl } from '../../../Hooks/utility';
import useDefaultImageIsAvailable from '../../../Hooks/useDefaultImageIsAvailable';
import useFindSelectedImage from '../../../Hooks/useFindSelectedImage';
import placeholderImage from '../../../assets/images/generic_plugin_images/default.jpg';
import topicOptions from '../../../data/topicOptions';
import { asItemList } from '../pluginListLayouts';

const EMPTY = 'None set';
const FUNCTION_GROUP_LOOKUP = buildFunctionGroupLookup();
const FUNCTION_GROUP_ORDER = buildFunctionGroupOrder();

function isFavoriteValue(value) {
  return value === true || value === 'true' || value === 'True';
}

function isFalseyFlag(value) {
  return ['false', 'False', '0', 'no', 'No'].includes(value);
}

function isTruthyFlag(value) {
  return value === true || value === 'true' || value === 'True' || value === 'yes' || value === 'Yes';
}

function buildFunctionGroupLookup() {
  const lookup = new Map();
  (topicOptions.functions || []).forEach((option) => {
    if (typeof option !== 'string' || option.startsWith('SPACER-')) return;
    const parts = option.split(' ~ ');
    if (parts.length < 2) return;
    lookup.set(parts[parts.length - 1], parts[0]);
  });
  return lookup;
}

function buildFunctionGroupOrder() {
  const order = [];
  (topicOptions.functions || []).forEach((option) => {
    if (typeof option !== 'string' || !option.startsWith('SPACER-')) return;
    const label = option.split(' ~ ')[1];
    if (label && !order.includes(label)) order.push(label);
  });
  order.push('Other');
  return order;
}

function cleanItems(value) {
  return asItemList(value)
    .map((item) => String(item).trim())
    .filter((item) => item && item !== '—' && item !== '-');
}

function displayFunctionName(item) {
  if (item.includes(' ~ ')) return item.split(' ~ ').pop().trim() || item;
  return item;
}

function groupFunctionItems(items) {
  const bucket = new Map();
  items.forEach((item) => {
    const label = displayFunctionName(item);
    if (!label) return;
    const group = FUNCTION_GROUP_LOOKUP.get(label) || FUNCTION_GROUP_LOOKUP.get(item) || 'Other';
    if (!bucket.has(group)) bucket.set(group, []);
    if (!bucket.get(group).includes(label)) bucket.get(group).push(label);
  });
  return FUNCTION_GROUP_ORDER.filter((name) => bucket.has(name)).map((name) => ({
    name,
    items: bucket.get(name),
  }));
}

function resolvePhotoSrc(tool, functions, findSelectedImage, defaultImageIsAvailable, defaultImages) {
  const raw = tool && tool.photoURL;
  if (isValidHttpUrl(raw)) return preferHttpsUrl(raw);
  if (raw) return findSelectedImage(raw) || placeholderImage;
  return defaultImageIsAvailable(functions, defaultImages) || placeholderImage;
}

function formatOversampling(value) {
  const items = asItemList(value);
  if (!items.length) return EMPTY;
  const labels = items
    .map((item) => {
      if (isFalseyFlag(item)) return 'No';
      if (isTruthyFlag(item)) return 'Yes';
      return item;
    })
    .filter((item, index, list) => list.indexOf(item) === index);
  if (labels.length === 1) return labels[0];
  if (labels.every((item) => item === 'No')) return 'No';
  return labels.filter((item) => item !== 'No').join(', ') || 'No';
}

function formatPhotoSource(tool) {
  const raw = tool && tool.photoURL ? String(tool.photoURL).trim() : '';
  if (isValidHttpUrl(raw)) {
    const href = preferHttpsUrl(raw);
    try {
      return { href, label: new URL(href).hostname.replace(/^www\./, '') };
    } catch (error) {
      return { href, label: href };
    }
  }
  if (raw) return { href: '', label: 'Custom image' };
  return { href: '', label: 'Default image' };
}

function hostLabel(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch (error) {
    return url;
  }
}

function StarRating({ value }) {
  const n = Number(value);
  const filled = Number.isFinite(n) && n > 0 ? Math.max(0, Math.min(5, Math.round(n))) : 0;
  return (
    <span
      className={styles.stars}
      aria-label={filled ? `Rated ${filled} of 5` : 'No rating'}
    >
      {[1, 2, 3, 4, 5].map((index) => (
        <span
          key={index}
          className={index <= filled ? styles.starOn : styles.starOff}
          aria-hidden="true"
        >
          ★
        </span>
      ))}
      <span className={styles.starCaption}>{filled ? `${filled} / 5` : 'Unrated'}</span>
    </span>
  );
}

function EmptyValue() {
  return <span className={styles.empty}>{EMPTY}</span>;
}

function ChipList({ items }) {
  if (!items.length) return <EmptyValue />;
  return (
    <div className={styles.chips}>
      {items.map((item, index) => (
        <span key={`${item}-${index}`} className={styles.chip} title={item}>
          {item}
        </span>
      ))}
    </div>
  );
}

function ChipGroup({ label, items, tone, grouped }) {
  return (
    <section className={`${styles.topic} ${styles[`topic-${tone}`] || ''}`}>
      <h3 className={styles.topicLabel}>{label}</h3>
      {grouped && grouped.length > 1 ? (
        <div className={styles.functionGroups}>
          {grouped.map((group) => (
            <div key={group.name} className={styles.functionGroup}>
              <p className={styles.functionGroupLabel}>{group.name}</p>
              <ChipList items={group.items} />
            </div>
          ))}
        </div>
      ) : (
        <ChipList items={items} />
      )}
    </section>
  );
}

function Fact({ label, children }) {
  return (
    <div className={styles.fact}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function ToolDetailDialog({ tool, toolId, onClose, onEdit }) {
  const { defaultImages } = useSelector((state) => state.toolsData);
  const defaultImageIsAvailable = useDefaultImageIsAvailable();
  const findSelectedImage = useFindSelectedImage();
  const panelRef = useRef(null);

  const handleClose = useCallback(() => {
    if (typeof onClose === 'function') onClose();
  }, [onClose]);

  useEffect(() => {
    panelRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

  if (!tool) return null;

  const functions = cleanItems(tool.functions);
  const color = cleanItems(tool.color);
  const precision = cleanItems(tool.precision);
  const functionGroups = groupFunctionItems(functions);
  const photoSrc = resolvePhotoSrc(
    tool,
    tool.functions,
    findSelectedImage,
    defaultImageIsAvailable,
    defaultImages,
  );
  const company = tool.company ? String(tool.company).trim() : '';
  const notes = tool.notes ? String(tool.notes).trim() : '';
  const status = tool.status ? String(tool.status).trim() : '';
  const rating = tool.rating;
  const productURL = isValidHttpUrl(tool.productURL) ? tool.productURL : '';
  const productRaw = tool.productURL ? String(tool.productURL).trim() : '';
  const favOn = isFavoriteValue(tool.favorite);
  const oversampling = formatOversampling(tool.oversampling);
  const photoSource = formatPhotoSource(tool);
  const statusClass = status
    ? styles[`status-${status.replace(/\s+/g, '')}`] || ''
    : '';

  const dialog = (
    <div className={styles.root}>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close plugin view"
        onClick={handleClose}
      />
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tool-detail-title"
        tabIndex={-1}
      >
        <header className={styles.hero}>
          <div className={styles.photo}>
            <img src={photoSrc} alt="" />
          </div>
          <div className={styles.identity}>
            <p className={styles.kicker}>Plugin</p>
            <h2 id="tool-detail-title" className={styles.title}>
              {tool.name || 'Untitled plugin'}
            </h2>
            <p className={styles.meta}>
              {company ? <span>{company}</span> : <span className={styles.empty}>No company</span>}
              <span aria-hidden="true"> · </span>
              {status ? (
                <span className={`${styles.statusPill} ${statusClass}`}>{status}</span>
              ) : (
                <span className={styles.empty}>No status</span>
              )}
            </p>
            <div className={styles.heroStats}>
              <StarRating value={rating} />
              <span className={`${styles.favMark} ${favOn ? styles.favMarkOn : ''}`}>
                {favOn ? '♥ Favorite' : '♡ Not a favorite'}
              </span>
              {productURL ? (
                <a
                  className={styles.productLink}
                  href={productURL}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open product page →
                </a>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            className={styles.close}
            onClick={handleClose}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        <div className={styles.body}>
          <div className={styles.topics}>
            <ChipGroup
              label="Functions"
              items={functions}
              tone="functions"
              grouped={functionGroups}
            />
            <div className={styles.topicStack}>
              <ChipGroup label="Color" items={color} tone="color" />
              <ChipGroup label="Precision" items={precision} tone="precision" />
            </div>
          </div>

          <section className={styles.notes}>
            <h3 className={styles.topicLabel}>Notes</h3>
            {notes ? <p>{notes}</p> : <EmptyValue />}
          </section>

          <section className={styles.dossier}>
            <h3 className={styles.topicLabel}>Details</h3>
            <dl className={styles.facts}>
              <Fact label="Company">{company || <EmptyValue />}</Fact>
              <Fact label="Status">{status || <EmptyValue />}</Fact>
              <Fact label="Rating">
                {Number(rating) > 0 ? `${Number(rating)} / 5` : <EmptyValue />}
              </Fact>
              <Fact label="Favorite">{favOn ? 'Yes' : 'No'}</Fact>
              <Fact label="Oversampling">{oversampling}</Fact>
              <Fact label="Product page">
                {productURL ? (
                  <a href={productURL} target="_blank" rel="noreferrer" title={productURL}>
                    {hostLabel(productURL)}
                  </a>
                ) : productRaw ? (
                  productRaw
                ) : (
                  <EmptyValue />
                )}
              </Fact>
              <Fact label="Photo">
                {photoSource.href ? (
                  <a
                    href={photoSource.href}
                    target="_blank"
                    rel="noreferrer"
                    title={photoSource.href}
                  >
                    {photoSource.label}
                  </a>
                ) : (
                  photoSource.label
                )}
              </Fact>
            </dl>
          </section>
        </div>

        <footer className={styles.footer}>
          <button type="button" className={styles.ghostBtn} onClick={handleClose}>
            Close
          </button>
          <button
            type="button"
            className={styles.editBtn}
            onClick={() => {
              handleClose();
              if (typeof onEdit === 'function') onEdit(tool, toolId);
            }}
          >
            Edit plugin
          </button>
        </footer>
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}

export default ToolDetailDialog;
