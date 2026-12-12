import styles from './LocalErrorDisplay.module.css';
import CardPrimary from '../../../UI/Cards/CardPrimary/CardPrimary';

const LocalErrorDisplay = (props) => {
  const title = props.title || 'Oh no! Something is wrong.';
  const message = props.message;
  const mailBody = encodeURIComponent(
    'Hello! An error occurred in Audio Plugin Organizer: ' + (message || ''),
  );

  return (
    <CardPrimary styles={{ width: '100%', maxWidth: '42rem' }}>
      <div className={styles.panel} role="alert">
        <div className={styles.mark} aria-hidden="true">
          <svg viewBox="0 0 24 24" className={styles.icon}>
            <circle
              cx="12"
              cy="12"
              r="9.2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M12 7.4v6.1"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="12" cy="16.7" r="1.05" fill="currentColor" />
          </svg>
        </div>
        <div className={styles.body}>
          <p className={styles.kicker}>Error</p>
          <h3 className={styles.title}>{title}</h3>
          {message ? <p className={styles.message}>{message}</p> : null}
          <p className={styles.help}>
            If this keeps happening, send a quick note so we can look into it.
          </p>
          <a
            className={styles.mail}
            href={`mailto:general@glassinteractive.com?body=${mailBody}`}
          >
            Email support
          </a>
        </div>
      </div>
    </CardPrimary>
  );
};

export default LocalErrorDisplay;
