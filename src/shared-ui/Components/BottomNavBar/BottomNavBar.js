import { useDispatch, useSelector } from 'react-redux';
import styles from './BottomNavBar.module.css';
import { audioToolDataActions } from '../../store/audioToolDataSlice';
import { hasActiveFilters } from '../../Hooks/SetFilteredToolList';

function ChevronUp() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3.5 10.25 8 5.75l4.5 4.5" />
    </svg>
  );
}

function ChevronDown() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3.5 5.75 8 10.25l4.5-4.5" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8 3.2v9.6M3.2 8h9.6" />
    </svg>
  );
}

const BottomNavBar = () => {
  const dispatch = useDispatch();
  const { allTools, filteredToolsIds, currentFilters, searchQuery } =
    useSelector((state) => state.toolsData);

  const totalCount = allTools
    ? Object.values(allTools).filter((tool) => tool && tool._id !== 'error')
        .length
    : 0;
  const filtersOn = hasActiveFilters(currentFilters, searchQuery);
  const visibleCount = filtersOn
    ? (filteredToolsIds || []).length
    : totalCount;

  const addAToolButtonHandler = () => {
    dispatch(audioToolDataActions.goToAddATool());
  };

  const goToTopButtonHandler = () => {
    const list = document.getElementById('tool-row-list');
    if (list) {
      const y = list.getBoundingClientRect().top + window.scrollY - 88;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToBottomButtonHandler = () => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth',
    });
  };

  const countLabel = filtersOn
    ? `${visibleCount.toLocaleString()} of ${totalCount.toLocaleString()}`
    : totalCount.toLocaleString();
  const countNoun = visibleCount === 1 ? 'plugin' : 'plugins';

  return (
    <nav className={styles.bar} aria-label="Library shortcuts">
      <p className={styles.meta}>
        <strong>{countLabel}</strong>
        <span>
          {filtersOn ? ' matching' : ''} {countNoun}
        </span>
      </p>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.navBtn}
          onClick={goToTopButtonHandler}
          title="Jump to the top of the library"
        >
          <ChevronUp />
          <span>Top</span>
        </button>

        <button
          type="button"
          className={styles.addBtn}
          onClick={addAToolButtonHandler}
          title="Add a plugin or tool"
        >
          <PlusIcon />
          <span>Add plugin</span>
        </button>

        <button
          type="button"
          className={styles.navBtn}
          onClick={goToBottomButtonHandler}
          title="Jump to the end of the library"
        >
          <ChevronDown />
          <span>End</span>
        </button>
      </div>
    </nav>
  );
};

export default BottomNavBar;
