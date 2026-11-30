import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import styles from './EditToolDialog.module.css';
import PushButton from '../../../UI/Buttons/PushButton/PushButton';
import AddAToolFormElms from '../../AddATool/AddAToolFormElms';
import LocalErrorDisplay from '../../ErrorHandling/LocalErrorDisplay/LocalErrorDisplay';
import Login from '../../User/Login/Login';
import GatherToolData from '../../../Hooks/GatherToolData';
import GetPluginFormInputsWithOptions from '../../../Hooks/GetPluginFormInputsWithOptions';
import useGroomAudioFormData from '../../../Hooks/useGroomAudioFormData';
import useSaveAudioFormData from '../../../Hooks/useSaveAudioFormData';
import useRunGatherToolData from '../../../Hooks/useRunGatherToolData';
import { groomFormOutput } from '../../../Hooks/utility';
import { deleteAPlugin as deleteDocFromDb } from '../../../storage/audioToolsDB';
import { loadingRequestsActions } from '../../../store/loadingRequestsSlice';

function EditToolDialog({ tool, toolId, onClose, onDeleted }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const { toolsMetadata, toolsSchema } = useSelector(
    (state) => state.toolsData,
  );
  const formRef = useRef(null);
  const panelRef = useRef(null);
  const groomAudioFormData = useGroomAudioFormData();
  const saveAudioFormData = useSaveAudioFormData();
  const getRunGatherToolData = useRunGatherToolData();
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [localError, setLocalError] = useState({
    active: false,
    message: null,
  });

  const formInputData = useMemo(
    () => GetPluginFormInputsWithOptions(toolsSchema, toolsMetadata),
    [toolsSchema, toolsMetadata],
  );

  const formData = useMemo(() => {
    if (!tool || !formInputData || formInputData.length === 0) return null;
    const toolForForm = {
      ...tool,
      functions: Array.isArray(tool.functions) ? tool.functions : [],
    };
    try {
      return groomFormOutput([toolForForm], formInputData);
    } catch (error) {
      console.log('Edit form groom error', error);
      return null;
    }
  }, [tool, formInputData]);

  const makeLoadingRequest = () =>
    dispatch(loadingRequestsActions.addToLoadRequest());
  const removeLoadingRequest = () =>
    dispatch(loadingRequestsActions.removeFromLoadRequest());

  const runGatherToolData = () => {
    makeLoadingRequest();
    getRunGatherToolData(user, setLocalError, GatherToolData);
    setTimeout(() => {
      removeLoadingRequest();
    }, 2000);
  };

  const requestClose = useCallback(() => {
    if (saving) return;
    if (!dirty) {
      onClose();
      return;
    }
    window.DayPilot.confirm(
      'Discard unsaved changes to this plugin?',
    ).then((args) => {
      if (!args.canceled) onClose();
    });
  }, [dirty, onClose, saving]);

  const handleSave = (event) => {
    if (event) event.preventDefault();
    if (saving || !formRef.current) return;
    const data = new FormData(formRef.current);
    const dataEntries = [...data.entries()];
    const { groomedToolsData } = groomAudioFormData(dataEntries, 'update');
    if (!groomedToolsData || Object.keys(groomedToolsData).length === 0) {
      return;
    }
    setSaving(true);
    saveAudioFormData(
      groomedToolsData,
      user,
      'update',
      () => {
        const finish = () => {
          setSaving(false);
          onClose();
          setTimeout(() => {
            runGatherToolData();
          }, 400);
        };
        window.DayPilot.alert(
          'This plugin was updated in your library.',
        )
          .then(finish)
          .catch(finish);
      },
      () => {
        setSaving(false);
      },
      false,
      () => {
        setSaving(false);
        setShowLoginModal(true);
      },
    );
    setTimeout(() => {
      setSaving(false);
    }, 8000);
  };

  const handleDelete = (event) => {
    event.preventDefault();
    const pluginName = tool?.name || 'this plugin';
    const companyLabel = tool?.company ? ` by ${tool.company}` : '';
    window.DayPilot.confirm(
      'Are you sure you want to delete this tool?<br/><br/><span style="color: var(--iq-color-accent);font-weight: 700;">' +
        pluginName +
        companyLabel +
        '</span><br/><br/>This can not be undone. You might want to use the CSV download at the bottom of the page to backup your production tools first.<br/><br/>Clicking <span style="color: var(--iq-color-alert-red);font-weight: 700;">CANCEL</span> returns to the form, while clicking <span style="color: var(--iq-color-accent);font-weight: 700;">OK</span> will delete this tool.',
    ).then((args) => {
      if (args.canceled) return;
      window.DayPilot.confirm(
        'Last chance!<br/><br/>Are you absolutely sure you want to delete this?<br/><br/><span style="color: var(--iq-color-alert-red);font-weight: 700;">' +
          pluginName +
          companyLabel +
          '</span><br/><br/>This can not be undone.',
      ).then((secondArgs) => {
        if (secondArgs.canceled) return;
        deleteDocFromDb(toolId, user)
          .then((res) => {
            if (res.status < 299) {
              onDeleted(toolId);
            } else {
              window.DayPilot.alert(
                'There was an error when trying to delete this production tool. Here is the message from the server: ' +
                  res.response?.data?.message +
                  '. Be sure you have an internet connection and try again.',
              );
            }
          })
          .catch(() => {
            window.DayPilot.alert(
              'There was an error when trying to delete this entry. Be sure you have an internet connection and try again.',
            );
          });
      });
    });
  };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose]);

  const dialog = (
    <div className={styles.root}>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close editor"
        onClick={requestClose}
      />
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-tool-dialog-title"
        tabIndex={-1}
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <p className={styles.kicker}>Edit plugin</p>
            <h2 id="edit-tool-dialog-title" className={styles.title}>
              {tool?.name || 'Untitled plugin'}
            </h2>
            <p className={styles.meta}>
              {tool?.company ? <span>{tool.company}</span> : null}
              {tool?.company && toolId ? <span aria-hidden="true"> · </span> : null}
              {toolId ? <span className={styles.toolId}>ID {toolId}</span> : null}
            </p>
          </div>
          <button
            type="button"
            className={styles.close}
            onClick={requestClose}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        <form
          ref={formRef}
          id="edit-tool-form"
          className={`${styles.form} inner-wrap form`}
          onSubmit={handleSave}
          onChange={() => setDirty(true)}
          onKeyDown={(event) => {
            if (
              (event.metaKey || event.ctrlKey) &&
              event.key.toLowerCase() === 's'
            ) {
              event.preventDefault();
              handleSave();
            }
          }}
        >
          <div className={styles.body}>
            {localError.active && (
              <LocalErrorDisplay message={localError.message} />
            )}
            {formData ? (
              <AddAToolFormElms
                formData={formData}
                hideCancelButton
                variant="edit"
                ignoreFormOpen
                setFormParentOpen={() => {}}
                cancelOneForm={requestClose}
              />
            ) : (
              <p className={styles.loadingNote}>Preparing the editor…</p>
            )}
          </div>

          <footer className={styles.footer}>
            <PushButton
              inputOrButton="button"
              colorType="primary"
              size="small"
              className={styles.deleteButton}
              onClick={handleDelete}
            >
              Delete
            </PushButton>
            <div className={styles.footerActions}>
              <PushButton
                inputOrButton="button"
                colorType="primary"
                size="small"
                onClick={requestClose}
              >
                Cancel
              </PushButton>
              <PushButton
                inputOrButton="button"
                colorType="secondary"
                size="small"
                onClick={handleSave}
              >
                {saving ? 'Saving…' : 'Save changes'}
              </PushButton>
            </div>
          </footer>
        </form>

        {showLoginModal && (
          <div className={styles.loginPanel}>
            <Login
              callback={() => {
                window.DayPilot.alert(
                  'You are now logged back in and can save your work.',
                );
                setShowLoginModal(false);
              }}
            />
            <PushButton
              inputOrButton="button"
              colorType="secondary"
              size="small"
              onClick={() => setShowLoginModal(false)}
            >
              Cancel
            </PushButton>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}

export default EditToolDialog;
