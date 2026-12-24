import styles from './AddToLibraryBar.module.css';

function addButtonLabel(selectedCount, saving) {
  if (saving) return 'Adding to My library…';
  if (selectedCount === 1) return 'Add 1 plugin to My library';
  if (selectedCount > 1) {
    return 'Add ' + selectedCount + ' plugins to My library';
  }
  return 'Add to My library';
}

const AddToLibraryBar = ({
  selectedCount = 0,
  saving = false,
  onAdd,
  message = '',
}) => {
  const count = Number(selectedCount) || 0;
  return (
    <div className={styles.bar} data-testid="add-to-library-bar">
      {message ? (
        <p className={styles.message} role="status">
          {message}
        </p>
      ) : (
        <p className={styles.help}>
          {count === 0
            ? 'Check the plugins you want, then click to add them to My library.'
            : count === 1
              ? '1 plugin checked'
              : count + ' plugins checked'}
        </p>
      )}
      <button
        type="button"
        className={styles.button}
        onClick={onAdd}
        disabled={saving || count === 0}
      >
        {addButtonLabel(count, saving)}
      </button>
    </div>
  );
};

export default AddToLibraryBar;
