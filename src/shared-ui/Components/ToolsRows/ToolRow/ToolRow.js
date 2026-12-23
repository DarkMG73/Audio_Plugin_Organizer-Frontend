import { useState, useEffect, memo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import styles from './ToolRow.module.css';
import layoutStyles from './ToolLayouts.module.css';
import { isValidHttpUrl, preferHttpsUrl } from '../../../Hooks/utility';
import CardSecondary from '../../../UI/Cards/CardSecondary/CardSecondary';
import useDefaultImageIsAvailable from '../../../Hooks/useDefaultImageIsAvailable';
import useFindSelectedImage from '../../../Hooks/useFindSelectedImage';
import placeholderImage from '../../../assets/images/generic_plugin_images/default.jpg';
import useSaveAudioFormData from '../../../Hooks/useSaveAudioFormData';
import useRunGatherToolData from '../../../Hooks/useRunGatherToolData';
import GatherToolData from '../../../Hooks/GatherToolData';
import { loadingRequestsActions } from '../../../store/loadingRequestsSlice';
import {
  asItemList,
  normalizeDisplayFormat,
} from '../pluginListLayouts';

const CHIP_LIMITS = {
  essentials: { functions: 3, color: 2, precision: 2 },
  compact: { functions: 2, color: 1, precision: 1 },
};

const CHIP_CLASS = {
  functions: layoutStyles.chipFunctions,
  color: layoutStyles.chipColor,
  precision: layoutStyles.chipPrecision,
};

function isInlineImage(raw) {
  return typeof raw === 'string' && raw.slice(0, 11) === 'data:image/';
}

function resolvePhotoSrc(tool, functions, findSelectedImage, defaultImageIsAvailable, defaultImages) {
  const raw = tool && tool.photoURL;
  if (isInlineImage(raw)) return raw;
  if (isValidHttpUrl(raw)) return preferHttpsUrl(raw);
  if (raw) return findSelectedImage(raw) || placeholderImage;
  return defaultImageIsAvailable(functions, defaultImages) || placeholderImage;
}

function isFavoriteValue(value) {
  return value === true || value === 'true' || value === 'True';
}

function statusClassKey(status) {
  return String(status || '').replace(/\s+/g, '');
}

function StatusPill({ status }) {
  const key = statusClassKey(status);
  return (
    <div className={layoutStyles.statusRail} aria-hidden={!status || undefined}>
      {status ? (
        <span
          className={`${layoutStyles.listStatus} ${
            layoutStyles[`listStatus${key}`] || ''
          }`}
        >
          {status}
        </span>
      ) : null}
    </div>
  );
}

function rowStatusClass(status) {
  const key = statusClassKey(status);
  return key && layoutStyles[`rowStatus${key}`]
    ? layoutStyles[`rowStatus${key}`]
    : '';
}

function ChipList({ items, tone, limit, hideEmpty }) {
  if (!items.length) {
    if (hideEmpty) return null;
    return <span className={layoutStyles.plainValue}>None set</span>;
  }
  const cap = limit || items.length;
  const shown = items.slice(0, cap);
  const extra = items.length - shown.length;
  return (
    <div className={layoutStyles.chips}>
      {shown.map((item, index) => (
        <span
          key={`${tone || 'chip'}-${item}-${index}`}
          className={`${layoutStyles.chip} ${CHIP_CLASS[tone] || ''}`}
          title={item}
        >
          {item}
        </span>
      ))}
      {extra > 0 && (
        <span className={`${layoutStyles.chip} ${layoutStyles.chipMore}`} title={items.slice(cap).join(', ')}>
          +{extra}
        </span>
      )}
    </div>
  );
}

function Field({ label, items, tone, limit, children, showEmpty }) {
  const empty = !children && (!items || items.length === 0);
  if (empty && !showEmpty) return null;
  return (
    <div className={layoutStyles.field}>
      <span className={layoutStyles.fieldLabel}>{label}</span>
      {children || <ChipList items={items || []} tone={tone} limit={limit} />}
    </div>
  );
}

function ListChipGroup({ label, items, tone }) {
  if (!items || items.length === 0) return null;
  return (
    <div className={layoutStyles.listChipGroup}>
      <span className={layoutStyles.fieldLabel}>{label}</span>
      <ChipList items={items} tone={tone} hideEmpty />
    </div>
  );
}

function ActionButton({ className, onClick, children, title, selected }) {
  return (
    <button
      type="button"
      className={className}
      title={title}
      aria-pressed={selected ? 'true' : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function ToolRow(props) {
  const dispatch = useDispatch();
  const { defaultImages } = useSelector((state) => state.toolsData);
  const [submitFavChange, setSubmitFavChange] = useState(null);
  const [localError, setLocalError] = useState({
    active: false,
    message: null,
  });
  const user = useSelector((state) => state.auth.user);
  const functions = (props.tool && props.tool.functions) || [];
  const defaultImageIsAvailable = useDefaultImageIsAvailable();
  const findSelectedImage = useFindSelectedImage();
  const saveAudioFormData = useSaveAudioFormData();
  const getRunGatherToolData = useRunGatherToolData();
  const makeLoadingRequest = function () {
    return dispatch(loadingRequestsActions.addToLoadRequest());
  };
  const removeLoadingRequest = function () {
    dispatch(loadingRequestsActions.removeFromLoadRequest());
  };
  const runGatherToolData = function (user, setLocalError, GatherToolData) {
    makeLoadingRequest();
    getRunGatherToolData(
      user,
      setLocalError,
      GatherToolData,
      undefined,
      removeLoadingRequest,
    );
  };
  const successCallback = () => {
    window.DayPilot.alert('This is now a Favorite in your library!');
    setTimeout(() => {
      runGatherToolData(user, setLocalError, GatherToolData);
    }, 1000);
  };
  const noUserCallback = () => {
    window.DayPilot.alert(
      'To set a favorite you will need to log in and set it within your own library. If you do not have an account, register at the top of the page to start your own library! :)',
    );
  };

  useEffect(() => {
    if (submitFavChange) {
      const newFav = !isFavorite;
      saveAudioFormData(
        [{ identifier: key, dbID: key, favorite: newFav.toString() }],
        user,
        'update',
        successCallback,
        noUserCallback,
        true,
      );
      setSubmitFavChange(false);
    }
  }, [submitFavChange]);

  const { tool, keyOne: key, isEditing, onEditTool, onViewTool } = props;
  const readOnly = Boolean(props.readOnly);
  const showCompanyAbovePhoto = Boolean(props.showCompanyAbovePhoto);
  const cardTopRow = props.cardTopRow || null;
  const layout = normalizeDisplayFormat(props.displayFormat);
  const [isFavorite, setIsFavorite] = useState(isFavoriteValue(tool && tool.favorite));

  useEffect(() => {
    if (tool && Object.hasOwn(tool, 'favorite')) {
      setIsFavorite(isFavoriteValue(tool.favorite));
    }
  }, [tool]);

  const rowEditButtonHandler = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (typeof onEditTool === 'function') onEditTool(tool, key);
  };

  const rowViewButtonHandler = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (typeof onViewTool === 'function') onViewTool(tool, key);
  };

  const handleFavorite = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!user) {
      noUserCallback();
      return;
    }
    setSubmitFavChange(true);
  };

  const photoSrc = resolvePhotoSrc(
    tool,
    functions,
    findSelectedImage,
    defaultImageIsAvailable,
    defaultImages,
  );
  const functionItems = asItemList(tool.functions);
  const colorItems = asItemList(tool.color);
  const precisionItems = asItemList(tool.precision);
  const ratingLabel = tool.rating ? `★ ${tool.rating}` : '';
  const company = tool.company ? String(tool.company) : '';
  const notes = tool.notes ? String(tool.notes) : '';
  const status = tool.status ? String(tool.status) : '';
  const oversampling = asItemList(tool.oversampling)
    .filter((item) => !['false', 'False', '0', 'no', 'No'].includes(item))
    .map((item) => (item === 'true' || item === 'True' ? 'Yes' : item));
  const productURL = isValidHttpUrl(tool.productURL) ? tool.productURL : '';
  const favOn = isFavoriteValue(isFavorite);

  const favoriteButton = (className) => (
    <button
      type="button"
      className={className}
      onClick={handleFavorite}
      aria-label={favOn ? 'Remove favorite' : 'Add favorite'}
      title={favOn ? 'Favorited' : 'Favorite'}
    >
      {favOn ? '♥' : '♡'}
    </button>
  );

  const cardActions = (
    <div className={layoutStyles.cardActions}>
      <ActionButton
        className={layoutStyles.viewBtn}
        title="Open full plugin view"
        onClick={rowViewButtonHandler}
      >
        View
      </ActionButton>
      <ActionButton
        className={`${layoutStyles.editBtn}${isEditing ? ` ${layoutStyles.editBtnOn}` : ''}`}
        title="Edit plugin"
        selected={isEditing}
        onClick={rowEditButtonHandler}
      >
        Edit
      </ActionButton>
    </div>
  );

  const listActions = (
    <div className={layoutStyles.listEdit}>
      <ActionButton
        className={layoutStyles.listViewBtn}
        title="Open full plugin view"
        onClick={rowViewButtonHandler}
      >
        View
      </ActionButton>
      <ActionButton
        className={`${layoutStyles.listEditBtn}${isEditing ? ` ${layoutStyles.editBtnOn}` : ''}`}
        title="Edit plugin"
        selected={isEditing}
        onClick={rowEditButtonHandler}
      >
        Edit
      </ActionButton>
    </div>
  );

  const limits = CHIP_LIMITS[layout] || CHIP_LIMITS.essentials;
  const libraryStatus = readOnly ? '' : status;
  const showStatusMark =
    Boolean(libraryStatus) && libraryStatus.toLowerCase() !== 'active';

  let body;
  const rowMark = showStatusMark ? rowStatusClass(status) : '';

  if (layout === 'list') {
    body = (
      <div className={`${layoutStyles.listRow} ${rowMark}`.trim()}>
        <StatusPill status={showStatusMark ? status : ''} />
        {!readOnly &&
          favoriteButton(
            `${layoutStyles.listFav}${favOn ? ` ${layoutStyles.listFavOn}` : ''}`,
          )}
        <button
          type="button"
          className={layoutStyles.listThumb}
          title={`Open ${tool.name}`}
          onClick={rowViewButtonHandler}
        >
          <img src={photoSrc} alt="" loading="lazy" decoding="async" />
        </button>
        <div className={layoutStyles.listIdentity}>
          <button
            type="button"
            className={layoutStyles.listName}
            title={`Open ${tool.name}`}
            onClick={rowViewButtonHandler}
          >
            {tool.name}
          </button>
          {company ? (
            <p className={layoutStyles.listCompany}>{company}</p>
          ) : null}
        </div>
        {ratingLabel ? (
          <div className={layoutStyles.listRating}>{ratingLabel}</div>
        ) : (
          <div className={layoutStyles.listRating} />
        )}
        {!readOnly && listActions}
        {(functionItems.length > 0 ||
          colorItems.length > 0 ||
          precisionItems.length > 0) && (
          <div className={layoutStyles.listChips}>
            <ListChipGroup
              label="functions"
              items={functionItems}
              tone="functions"
            />
            <ListChipGroup label="color" items={colorItems} tone="color" />
            <ListChipGroup
              label="precision"
              items={precisionItems}
              tone="precision"
            />
          </div>
        )}
      </div>
    );
  } else if (layout === 'compact') {
    body = (
      <div className={`${layoutStyles.compactRow} ${rowMark}`.trim()}>
        <StatusPill status={showStatusMark ? status : ''} />
        {!readOnly &&
          favoriteButton(
            `${layoutStyles.listFav}${favOn ? ` ${layoutStyles.listFavOn}` : ''}`,
          )}
        <div className={layoutStyles.compactIdentity}>
          <button
            type="button"
            className={layoutStyles.listName}
            title={`Open ${tool.name}`}
            onClick={rowViewButtonHandler}
          >
            {tool.name}
          </button>
        </div>
        <div className={layoutStyles.listChips}>
          <ChipList items={functionItems} tone="functions" limit={limits.functions} hideEmpty />
          <ChipList items={colorItems} tone="color" limit={limits.color} hideEmpty />
          <ChipList items={precisionItems} tone="precision" limit={limits.precision} hideEmpty />
        </div>
        {ratingLabel ? (
          <div className={layoutStyles.listRating}>{ratingLabel}</div>
        ) : (
          <div className={layoutStyles.listRating} />
        )}
        {!readOnly && listActions}
      </div>
    );
  } else {
    const isFull = layout === 'full';
    body = (
      <div key={key + '1'} id={key} className="tool-result-container">
        <CardSecondary
          key={key + '1'}
          styles={{
            position: 'relative',
            minWidth: 0,
            width: '100%',
            height: '100%',
            minHeight: isFull ? '18rem' : undefined,
            overflow: 'visible',
            padding: isFull ? '0.7rem 0.8rem 0.5rem' : '0.45rem 0.65rem 0.35rem',
            textAlign: 'left',
          }}
          attributes={{ 'data-group': 'tools-wrap' }}
        >
          <div className={isFull ? layoutStyles.full : layoutStyles.essentials}>
            {cardTopRow}
            {showCompanyAbovePhoto && company ? (
              <p className={layoutStyles.companyAbovePhoto}>{company}</p>
            ) : null}
            {!readOnly &&
              favoriteButton(
                `${layoutStyles.favorite}${favOn ? ` ${layoutStyles.favoriteOn}` : ''}`,
              )}
            {ratingLabel && !cardTopRow && (
              <div className={layoutStyles.rating}>{ratingLabel}</div>
            )}
            <button
              type="button"
              className={layoutStyles.photo}
              onClick={rowViewButtonHandler}
              title={`Open ${tool.name}`}
            >
              <img src={photoSrc} alt="" loading="lazy" decoding="async" />
            </button>
            <button
              type="button"
              className={layoutStyles.name}
              title={`Open ${tool.name}`}
              onClick={rowViewButtonHandler}
            >
              {tool.name}
            </button>
            <div className={layoutStyles.fields}>
              <Field
                label="functions"
                items={functionItems}
                tone="functions"
                limit={isFull ? undefined : limits.functions}
                showEmpty={!isFull}
              />
              <Field
                label="color"
                items={colorItems}
                tone="color"
                limit={isFull ? undefined : limits.color}
                showEmpty={!isFull}
              />
              <Field
                label="precision"
                items={precisionItems}
                tone="precision"
                limit={isFull ? undefined : limits.precision}
                showEmpty={!isFull}
              />
              {isFull && company && (
                <Field label="company">
                  <span className={layoutStyles.plainValue}>{company}</span>
                </Field>
              )}
              {isFull && productURL && (
                <Field label="webpage">
                  <a
                    className={layoutStyles.link}
                    href={productURL}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Webpage ⮕
                  </a>
                </Field>
              )}
              {isFull && notes && (
                <Field label="notes">
                  <span className={`${layoutStyles.plainValue} ${layoutStyles.notes}`} title={notes}>
                    {notes}
                  </span>
                </Field>
              )}
              {isFull && (oversampling.length > 0 || libraryStatus) && (
                <div className={layoutStyles.metaRow}>
                  {oversampling.length > 0 && (
                    <Field label="oversampling" items={oversampling} />
                  )}
                  {libraryStatus && (
                    <Field label="status">
                      <span className={layoutStyles.plainValue}>
                        {libraryStatus}
                      </span>
                    </Field>
                  )}
                </div>
              )}
            </div>
            {!readOnly && cardActions}
          </div>
        </CardSecondary>
      </div>
    );
  }

  const statusClass = libraryStatus
    ? `${styles['status-' + libraryStatus] || ''} tool-row-wrap status-${libraryStatus}`
    : 'tool-row-wrap';

  return (
    <div
      className={`${styles['tool-row-wrap']} ${statusClass} layout-${layout}`.trim()}
      data-layout={layout}
    >
      {body}
    </div>
  );
}

export default memo(ToolRow, (prevProps, nextProps) => {
  return (
    prevProps.keyOne === nextProps.keyOne &&
    prevProps.openAll === nextProps.openAll &&
    prevProps.tool === nextProps.tool &&
    prevProps.isEditing === nextProps.isEditing &&
    prevProps.onEditTool === nextProps.onEditTool &&
    prevProps.onViewTool === nextProps.onViewTool &&
    prevProps.displayFormat === nextProps.displayFormat &&
    prevProps.readOnly === nextProps.readOnly &&
    prevProps.showCompanyAbovePhoto === nextProps.showCompanyAbovePhoto &&
    prevProps.cardTopRow === nextProps.cardTopRow &&
    prevProps.onCardToggle === nextProps.onCardToggle
  );
});
