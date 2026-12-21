import { Component } from 'react';
import styles from './ErrorBoundary.module.css';
import CardPrimary from '../../../UI/Cards/CardPrimary/CardPrimary';

export const DESKTOP_DOWNLOAD_URL =
  'https://www.glassinteractive.com/download-the-audio-plugin-organizer';

function isDesktopRenderer() {
  return Boolean(
    typeof window !== 'undefined' &&
      window.electron &&
      window.electron.ipcRenderer,
  );
}

function defaultReload() {
  if (typeof window !== 'undefined' && window.location) {
    window.location.reload();
  }
}

function defaultOpenDownload(url) {
  if (isDesktopRenderer() && window.electron.ipcRenderer.invoke) {
    return window.electron.ipcRenderer.invoke('shell:open-external', url);
  }
  if (typeof window !== 'undefined' && window.open) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: '', errorInfo: '' };
    this.handleRetry = this.handleRetry.bind(this);
    this.handleReload = this.handleReload.bind(this);
    this.handleDownload = this.handleDownload.bind(this);
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error: error,
    };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      hasError: true,
      error: error,
      errorInfo: errorInfo,
    });
  }

  handleRetry() {
    this.setState({ hasError: false, error: '', errorInfo: '' });
  }

  handleReload() {
    const reload = this.props.onReload || defaultReload;
    reload();
  }

  handleDownload(event) {
    if (event && event.preventDefault) event.preventDefault();
    const url = this.props.downloadUrl || DESKTOP_DOWNLOAD_URL;
    const openDownload = this.props.onDownload || defaultOpenDownload;
    openDownload(url);
  }

  render() {
    if (this.state.hasError) {
      const downloadUrl = this.props.downloadUrl || DESKTOP_DOWNLOAD_URL;
      const errorText = this.state.error
        ? this.state.error.toString()
        : 'Unknown error';
      const stack =
        this.state.errorInfo && this.state.errorInfo.componentStack
          ? this.state.errorInfo.componentStack
          : '';
      return (
        <CardPrimary
          styles={{
            width: '100%',
            maxWidth: '42rem',
            margin: '1.5rem auto',
          }}
        >
          <div className={styles.panel} role="alert">
            <p className={styles.kicker}>Component error</p>
            <h1 className={styles.title}>
              Oh no! This component is not working.
            </h1>
            <p className={styles.message}>
              Something did not load correctly. Reload the app, or download a
              new installer if this keeps happening.
            </p>
            {this.state.error ? (
              <p className={styles.detail}>{errorText}</p>
            ) : null}
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.action}
                onClick={this.handleRetry}
              >
                Try again
              </button>
              <button
                type="button"
                className={styles.action}
                onClick={this.handleReload}
              >
                Reload app
              </button>
              <a
                className={styles.action}
                href={downloadUrl}
                target="_blank"
                rel="noreferrer"
                onClick={this.handleDownload}
              >
                Download latest version
              </a>
              <a
                className={styles.mail}
                href={`mailto:general@glassinteractive.com?body=${encodeURIComponent(
                  'Hello! An error occurred in Audio Plugin Organizer: ' +
                    errorText +
                    ' ||| ' +
                    stack,
                )}`}
              >
                Email support
              </a>
            </div>
          </div>
        </CardPrimary>
      );
    }

    return <>{this.props.children}</>;
  }
}
