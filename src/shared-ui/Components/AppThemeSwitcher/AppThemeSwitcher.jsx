import { useState, useEffect } from 'react';
import Styles from './AppThemeSwitcher.module.scss';
import storage from '../../storage/storage';
import './appColorThemes/appColorThemeOne.css';
import './appColorThemes/appColorThemeTwo.css';
import '../../designSystem.css';

const themeOptions = {
  themeOne: 'Steel',
  themeTwo: 'Night',
};
const defaultTheme = 'themeOne';

function applyBodyTheme(theme) {
  Object.keys(themeOptions).forEach((key) => {
    document.body.classList.remove(key);
  });
  document.body.classList.add(theme);
}

const AppThemeSwitcher = () => {
  const [savedTheme, setSavedTheme] = useState(defaultTheme);

  const handleThemeChange = (theme) => {
    applyBodyTheme(theme);
    setSavedTheme(theme);
    storage('ADD', { appTheme: theme }, 'appTheme', false);
    window.dispatchEvent(new Event('apo-chrome-change'));
  };

  useEffect(() => {
    let cancelled = false;
    const syncFromStorage = () => {
      Promise.resolve(storage('GET', {}, 'appTheme')).then((themeSelection) => {
        if (cancelled) return;
        const theme =
          themeSelection && themeOptions[themeSelection.appTheme]
            ? themeSelection.appTheme
            : defaultTheme;
        applyBodyTheme(theme);
        setSavedTheme(theme);
      });
    };
    syncFromStorage();
    window.addEventListener('apo-chrome-change', syncFromStorage);
    return () => {
      cancelled = true;
      window.removeEventListener('apo-chrome-change', syncFromStorage);
    };
  }, []);

  return (
    <div className={Styles.switcher} role="group" aria-label="Color theme">
      {Object.entries(themeOptions).map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={`${Styles.option}${
            savedTheme === id ? ` ${Styles.active}` : ''
          }`}
          aria-pressed={savedTheme === id}
          onClick={() => handleThemeChange(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
};

export default AppThemeSwitcher;
