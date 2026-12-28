import styles from './PickerLayoutToggle.module.css';
import {
  PICKER_LAYOUTS,
  normalizePickerLayout,
} from './pickerLayout';

function LayoutIcon({ layout }) {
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

  if (layout === 'cards') {
    return (
      <svg {...common}>
        <rect x="1.5" y="1.5" width="5.4" height="5.4" rx="1" />
        <rect x="9.1" y="1.5" width="5.4" height="5.4" rx="1" />
        <rect x="1.5" y="9.1" width="5.4" height="5.4" rx="1" />
        <rect x="9.1" y="9.1" width="5.4" height="5.4" rx="1" />
      </svg>
    );
  }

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

const PickerLayoutToggle = ({ value, onChange }) => {
  const current = normalizePickerLayout(value);
  return (
    <div
      className={styles.selector}
      role="radiogroup"
      aria-label="Plugin layout"
      data-testid="picker-layout"
    >
      {PICKER_LAYOUTS.map((option) => {
        const isActive = current === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            className={
              styles.option + (isActive ? ' ' + styles.optionActive : '')
            }
            value={option.id}
            title={option.label + ' layout'}
            aria-label={option.label + ' layout'}
            onClick={() => onChange && onChange(option.id)}
          >
            <LayoutIcon layout={option.id} />
            <span className={styles.optionLabel}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default PickerLayoutToggle;
