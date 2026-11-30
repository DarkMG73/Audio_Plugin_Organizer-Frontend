import styles from './DisplayFormatSelector.module.css';
import {
  LAYOUTS,
  normalizeDisplayFormat,
} from '../ToolsRows/pluginListLayouts';

function DisplayFormatIcon({ format }) {
  const common = {
    width: 14,
    height: 14,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.35,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: 'false',
  };

  if (format === 'essentials') {
    return (
      <svg {...common}>
        <rect x="1.5" y="1.5" width="5.4" height="5.4" rx="1" />
        <rect x="9.1" y="1.5" width="5.4" height="5.4" rx="1" />
        <rect x="1.5" y="9.1" width="5.4" height="5.4" rx="1" />
        <rect x="9.1" y="9.1" width="5.4" height="5.4" rx="1" />
      </svg>
    );
  }

  if (format === 'full') {
    return (
      <svg {...common}>
        <rect x="1.5" y="1.5" width="6.2" height="13" rx="1.2" />
        <path d="M3.4 4.4h2.4" />
        <path d="M3.4 7h2.4" />
        <path d="M3.4 9.6h1.6" />
        <rect x="9.1" y="1.5" width="5.4" height="5.4" rx="1" />
        <rect x="9.1" y="9.1" width="5.4" height="5.4" rx="1" />
      </svg>
    );
  }

  if (format === 'list') {
    return (
      <svg {...common}>
        <rect x="1.5" y="2.2" width="3.2" height="3.2" rx="0.7" />
        <path d="M6.4 3.8h8.1" />
        <rect x="1.5" y="6.4" width="3.2" height="3.2" rx="0.7" />
        <path d="M6.4 8h8.1" />
        <rect x="1.5" y="10.6" width="3.2" height="3.2" rx="0.7" />
        <path d="M6.4 12.2h8.1" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M2 4.2h12" />
      <path d="M2 8h8.5" />
      <path d="M2 11.8h12" />
    </svg>
  );
}

function DisplayFormatSelector({ value, onChange }) {
  const current = normalizeDisplayFormat(value);
  return (
    <div
      className={styles.selector}
      role="radiogroup"
      aria-label="Plugin list layout"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        const ids = LAYOUTS.map((layout) => layout.id);
        const index = ids.indexOf(current);
        if (index < 0) return;
        event.preventDefault();
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const next = ids[(index + delta + ids.length) % ids.length];
        onChange(next);
      }}
    >
      {LAYOUTS.map((format) => {
        const isActive = current === format.id;
        return (
          <button
            key={format.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            className={`${styles.option}${isActive ? ` ${styles.optionActive}` : ''}`}
            id={`display-format-${format.id}-button`}
            value={format.id}
            title={`${format.label} layout`}
            onClick={(event) => {
              const nextFormat = event.currentTarget.value;
              if (nextFormat) onChange(nextFormat);
            }}
          >
            <DisplayFormatIcon format={format.id} />
            <span className={styles.optionLabel}>{format.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default DisplayFormatSelector;
