import { Fragment } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import styles from './ToolsRows.module.css';
import VirtualizedToolList from '../VirtualizedToolList/VirtualizedToolList';
import Card from '../../../UI/Cards/Card/Card';
import BarLoader from '../../../UI/Loaders/BarLoader/BarLoader';
import { audioToolDataActions } from '../../../store/audioToolDataSlice';

function ToolsRows(props) {
  const allTools = props.allTools;
  const toolsToDisplay = props.toolsToDisplay;
  const toolsToDisplayCategories = [];
  const toolsToDisplayRows = {};
  const openAll = Boolean(props.openAll);
  const displayFormat = props.displayFormat || 'essentials';
  const filteredToolsIds = props.filteredToolsIds;
  const dispatch = useDispatch();
  const { currentFilters, searchQuery } = useSelector(
    (state) => state.toolsData,
  );
  const isDesktopApp = Boolean(props.isDesktopApp);
  let filtersAreSelected = Boolean(
    (searchQuery && String(searchQuery).trim() !== '') ||
      (currentFilters &&
        Object.values(currentFilters).some(
          (value) => Array.isArray(value) && value.length > 0,
        )),
  );
  //  if (!headerPosition.hasOwnProperty("bottom")) headerPosition.bottom = 0;

  ////////////////////////////////////////
  /// FUNCTIONALITY
  ////////////////////////////////////////
  for (const k in toolsToDisplay) {
    if (k !== 'stats') {
      toolsToDisplayCategories.push(k);
      toolsToDisplayRows[k] = [];
      for (const key in toolsToDisplay[k]) {
        // Add the row
        toolsToDisplayRows[k].push(key);
      }
    }
  }

  // Set the order as alphabetical
  let sortedAllTools = [];
  for (const key in toolsToDisplay) {
    sortedAllTools.push([key, toolsToDisplay[key].name]);
  }
  sortedAllTools.sort(function (a, b) {
    const toolA = toolsToDisplay[a[0]] || {};
    const toolB = toolsToDisplay[b[0]] || {};
    const favA =
      toolA.favorite === true || toolA.favorite === 'true' ? 1 : 0;
    const favB =
      toolB.favorite === true || toolB.favorite === 'true' ? 1 : 0;
    if (favA !== favB) return favB - favA;
    const ratingA = Number(toolA.rating) || 0;
    const ratingB = Number(toolB.rating) || 0;
    if (ratingA !== ratingB) return ratingB - ratingA;
    return String(a[1] || '')
      .toLowerCase()
      .localeCompare(String(b[1] || '').toLowerCase());
  });

  ////////////////////////////////////////
  /// OUTPUT
  ////////////////////////////////////////
  return (
    <>
      <div
        key="toolsrows-1"
        className={
          styles['tools-rows-list-container'] +
          ' ' +
          'display-format-' +
          displayFormat
        }
      >
        {filtersAreSelected && filteredToolsIds.length <= 0 && (
          <p className={styles['empty-filter-hint']}>
            Nothing matches these filters. Clear a chip or drop a category to
            widen the list.
          </p>
        )}
        {!toolsToDisplay.hasOwnProperty('error') ? (
          <VirtualizedToolList
            sortedTools={sortedAllTools}
            toolsById={toolsToDisplay}
            displayFormat={displayFormat}
            openAll={openAll}
            onEditTool={props.onEditTool}
            onViewTool={props.onViewTool}
            editingToolId={props.editingToolId}
          />
        ) : (
          <Card
            key="toolsrows-2"
            styles={{
              borderRadius: 'var(--apo-radius-lg)',
              padding: '3em',
            }}
          >
            {!props.showLoader && (
              <Fragment>
                <h3 className={styles['no-plugin-title']}>
                  {toolsToDisplay.error['Audio & Video Plugin Status']}
                </h3>
                <p className={styles['no-plugin-text']}>
                  {toolsToDisplay.error['What you can do']}
                </p>
                <div className={styles['empty-cta-row']}>
                  {isDesktopApp && (
                    <button
                      type="button"
                      className={styles['empty-cta']}
                      onClick={() =>
                        dispatch(
                          audioToolDataActions.openAddSheet({ tab: 'mac' }),
                        )
                      }
                    >
                      Scan this Mac
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles['empty-cta-secondary']}
                    onClick={() =>
                      dispatch(
                        audioToolDataActions.openAddSheet({ tab: 'catalog' }),
                      )
                    }
                  >
                    Browse catalog
                  </button>
                </div>
              </Fragment>
            )}
            {props.showLoader && <BarLoader />}
          </Card>
        )}
      </div>
    </>
  );
}

export default ToolsRows;
