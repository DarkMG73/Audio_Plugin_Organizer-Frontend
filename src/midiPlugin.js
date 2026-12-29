import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import store from './midiPluginStore';
import MidiHome from './shared-ui/Pages/MidiHome/MidiHome';
import AppThemeSwitcher from './shared-ui/Components/AppThemeSwitcher/AppThemeSwitcher';
import { ErrorBoundary } from './shared-ui/Components/ErrorHandling/ErrorBoundary/ErrorBoundary';
import { installAppDialog } from './shared-ui/UI/Dialog/appDialog';
import './midiPlugin.css';

installAppDialog();

if (typeof document !== 'undefined' && document.body) {
  document.body.classList.add('themeTwo', 'can-hover', 'midi-plugin-host');
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <ErrorBoundary>
        <div className="midi-plugin-shell" data-testid="midi-plugin-shell">
          <header className="midi-plugin-chrome">
            <span className="midi-plugin-chrome-title">MIDI Manager</span>
            <AppThemeSwitcher />
          </header>
          <MidiHome host="plugin" />
        </div>
      </ErrorBoundary>
    </Provider>
  </React.StrictMode>,
);
