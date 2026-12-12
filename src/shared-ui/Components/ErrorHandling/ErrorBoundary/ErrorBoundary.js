import { Component } from 'react';
import styles from './ErrorBoundary.module.css';
import CardPrimary from '../../../UI/Cards/CardPrimary/CardPrimary';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: '', errorInfo: '' };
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

  render() {
    if (this.state.hasError) {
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
              Something did not load correctly. Check the connection, then
              refresh and try again.
            </p>
            {this.state.error ? (
              <p className={styles.detail}>{this.state.error.toString()}</p>
            ) : null}
            <p className={styles.help}>
              If this keeps happening, send a quick note so we can look into it.
            </p>
            <a
              className={styles.mail}
              href={`mailto:general@glassinteractive.com?body=${encodeURIComponent(
                'Hello! An error occurred in Audio Plugin Organizer: ' +
                  this.state.error.toString() +
                  ' ||| ' +
                  (this.state.errorInfo && this.state.errorInfo.componentStack
                    ? this.state.errorInfo.componentStack
                    : ''),
              )}`}
            >
              Email support
            </a>
          </div>
        </CardPrimary>
      );
    }

    return <>{this.props.children}</>;
  }
}
