import styles from './PickerViews.module.css';

function Thumb({ src }) {
  if (!src) {
    return <span className={styles.thumbFallback} aria-hidden="true" />;
  }
  return <img className={styles.thumb} src={src} alt="" />;
}

const PickerDenseList = ({ items, onToggle }) => (
  <ul className={styles.list} data-testid="picker-list">
    <li className={styles.listHeading}>
      <span className={styles.checkColumnHeading}>
        Check to add to My library
      </span>
    </li>
    {items.map((item) => (
      <li
        key={item.id}
        className={styles.row + (item.muted ? ' ' + styles.rowMuted : '')}
      >
        <label className={styles.rowMain}>
          <input
            type="checkbox"
            checked={item.selected}
            disabled={item.disabled}
            onChange={() => onToggle(item.id)}
            aria-label={'Add ' + item.name + ' to My library'}
          />
          <Thumb src={item.thumbSrc} />
          <span className={styles.meta}>
            <span className={styles.name}>{item.name}</span>
            {(item.company || item.sub) ? (
              <span className={styles.company}>
                {item.company}
                {item.company && item.sub ? ' · ' : ''}
                {item.sub}
              </span>
            ) : null}
          </span>
          {item.badge ? (
            <span
              className={
                styles.badge +
                ' ' +
                (styles['badge-' + item.badgeKind] || '')
              }
            >
              {item.badge}
            </span>
          ) : null}
        </label>
        {item.extra ? (
          <button
            type="button"
            className={styles.ignoreBtn}
            onClick={item.extra.onClick}
          >
            {item.extra.label}
          </button>
        ) : null}
      </li>
    ))}
  </ul>
);

export default PickerDenseList;
