import { useState, useEffect, useRef, Fragment } from 'react';
import Measure from 'react-measure';
import { useSelector, useDispatch } from 'react-redux';
import styles from './Header.module.css';
import PushButton from '../../UI/Buttons/PushButton/PushButton';
import LoginStatus from '../User/LoginStatus/LoginStatus';
import { headerDimensionsActions } from '../../store/elementDimensionsSlice';
import { authActions } from '../../store/authSlice';
import {
  workspaceActions,
  workspaceFromStorage,
  WORKSPACE_MIDI,
  WORKSPACE_PLUGINS,
  WORKSPACE_STORAGE_KEY,
} from '../../store/workspaceSlice';
import storage from '../../storage/storage';
import Logo from '../../assets/logos/icon.png';
import AppThemeSwitcher from '../AppThemeSwitcher/AppThemeSwitcher';

const HeaderBar = ({
  instance,
  user,
  loginSlidePanelOpen,
  adminPanelOpen,
  workspace,
  onWorkspaceChange,
  onLoginToggle,
  onAdminToggle,
}) => {
  return (
    <Fragment>
      <a href="#top" className={styles['section-title-wrap']}>
        <h1 className="section-title animate">
          {' '}
          <span className={styles['logo-wrap']}>
            <img src={Logo} alt="logo" />
          </span>
          Audio Plugin Organizer
        </h1>
      </a>
      <div className={styles.chrome}>
        <nav
          className={styles.workspace}
          aria-label="Workspace"
          data-testid="workspace-switcher"
        >
          <button
            type="button"
            className={
              styles.chromeBtn +
              (workspace === WORKSPACE_PLUGINS
                ? ' ' + styles.chromeBtnActive
                : '')
            }
            id={`workspace-plugins-btn-${instance}`}
            aria-pressed={workspace === WORKSPACE_PLUGINS ? 'true' : 'false'}
            aria-current={workspace === WORKSPACE_PLUGINS ? 'page' : undefined}
            onClick={() => onWorkspaceChange(WORKSPACE_PLUGINS)}
          >
            Plugins
          </button>
          <button
            type="button"
            className={
              styles.chromeBtn +
              (workspace === WORKSPACE_MIDI
                ? ' ' + styles.chromeBtnActive
                : '')
            }
            id={`workspace-midi-btn-${instance}`}
            aria-pressed={workspace === WORKSPACE_MIDI ? 'true' : 'false'}
            aria-current={workspace === WORKSPACE_MIDI ? 'page' : undefined}
            onClick={() => onWorkspaceChange(WORKSPACE_MIDI)}
          >
            MIDI
          </button>
        </nav>
        <nav className={styles.auth} aria-label="Account">
          {user && user.isAdmin && (
            <button
              type="button"
              className={styles.chromeBtn}
              id={`admin-btn-${instance}`}
              aria-expanded={adminPanelOpen ? 'true' : 'false'}
              aria-controls="apo-admin-panel"
              onClick={onAdminToggle}
            >
              Admin
            </button>
          )}
          {loginSlidePanelOpen ? (
            <button
              type="button"
              className={styles.chromeBtn}
              id={`close-auth-btn-${instance}`}
              value="close"
              onClick={onLoginToggle}
            >
              Close
            </button>
          ) : user ? (
            <button
              type="button"
              className={styles.chromeBtn}
              id={`logout-btn-${instance}`}
              value="logout"
              onClick={onLoginToggle}
            >
              Log out
            </button>
          ) : (
            <Fragment>
              <button
                type="button"
                className={styles.chromeBtn}
                id={`login-btn-${instance}`}
                value="login"
                onClick={onLoginToggle}
              >
                Log in
              </button>
              <button
                type="button"
                className={`${styles.chromeBtn} ${styles.chromeBtnAccent}`}
                id={`signup-btn-${instance}`}
                value="signup"
                onClick={onLoginToggle}
              >
                Sign up
              </button>
            </Fragment>
          )}
        </nav>
        <AppThemeSwitcher />
      </div>
    </Fragment>
  );
};

const Header = () => {
  const [scrolledUp, setScrolledUp] = useState(false);
  const [navbarHeight, setNavbarHeight] = useState(null);
  const user = useSelector((state) => state.auth.user);
  const loginSlidePanelOpen = useSelector(
    (state) => state.auth.loginPanelOpen,
  );
  const adminPanelOpen = useSelector((state) => state.auth.adminPanelOpen);
  const loginPanelMode = useSelector((state) => state.auth.loginPanelMode);
  const workspace = useSelector((state) =>
    state.workspace && state.workspace.current === WORKSPACE_MIDI
      ? WORKSPACE_MIDI
      : WORKSPACE_PLUGINS,
  );
  const showSignUpInLoginSlide = loginPanelMode === 'signup';
  const showNavbarClass = scrolledUp ? 'show-navbar' : 'hide-navbar';
  const dispatch = useDispatch();
  const workspaceHydratedRef = useRef(false);
  const scrollPositionToAtivateNavbar = 95;

  const closeLoginSlidePanel = () => {
    dispatch(authActions.closeLoginPanel());
  };
  const loginSlidePanelToggleButtonHandler = (e) => {
    const { value } = e.target.closest('button');
    if (value === 'close') {
      closeLoginSlidePanel();
    } else {
      dispatch(
        authActions.openLoginPanel(value === 'signup' ? 'signup' : 'login'),
      );
    }
  };
  const adminToggleButtonHandler = () => {
    dispatch(authActions.toggleAdminPanel());
  };
  const workspaceChangeHandler = (next) => {
    workspaceHydratedRef.current = true;
    dispatch(workspaceActions.setWorkspace(next));
    storage('ADD', { current: next }, WORKSPACE_STORAGE_KEY);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(storage('GET', false, WORKSPACE_STORAGE_KEY)).then(
      (raw) => {
        if (cancelled || workspaceHydratedRef.current) return;
        workspaceHydratedRef.current = true;
        dispatch(workspaceActions.setWorkspace(workspaceFromStorage(raw)));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  useEffect(() => {
    function onScroll() {
      const currentPosition = window.pageYOffset;
      if (currentPosition < scrollPositionToAtivateNavbar) {
        setScrolledUp(false);
      } else {
        setScrolledUp(true);
      }
    }

    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const init = {
      top: 0,
      right: 0,
      bottom: 43,
      left: 0,
      width: 0,
      height: 43,
    };
    setTimeout(() => {
      dispatch(headerDimensionsActions.updateHeaderDimensions(init));
    }, 500);
  }, []);
  useEffect(() => {
    if (
      navbarHeight &&
      Object.hasOwn(navbarHeight, 'bottom') &&
      navbarHeight.bottom >= 0 &&
      navbarHeight.bottom <= 200
    )
      dispatch(headerDimensionsActions.updateHeaderDimensions(navbarHeight));
  }, [navbarHeight]);

  return (
    <Fragment>
      <div
        className={
          styles['navbar-container'] +
          ' ' +
          styles['header-bar'] +
          ' ' +
          styles[showNavbarClass]
        }
      >
        <HeaderBar
          instance="dropin"
          user={user}
          loginSlidePanelOpen={loginSlidePanelOpen}
          adminPanelOpen={adminPanelOpen}
          workspace={workspace}
          onWorkspaceChange={workspaceChangeHandler}
          onLoginToggle={loginSlidePanelToggleButtonHandler}
          onAdminToggle={adminToggleButtonHandler}
        />
      </div>
      <Measure
        bounds
        onResize={(contentRect) => {
          setNavbarHeight(contentRect.bounds);
        }}
      >
        {({ measureRef }) => (
          <div ref={measureRef} className={styles['header-container']}>
            <div
              className={
                styles['fixed-header-container'] + ' ' + styles['header-bar']
              }
            >
              <HeaderBar
                instance="page"
                user={user}
                loginSlidePanelOpen={loginSlidePanelOpen}
                adminPanelOpen={adminPanelOpen}
                workspace={workspace}
                onWorkspaceChange={workspaceChangeHandler}
                onLoginToggle={loginSlidePanelToggleButtonHandler}
                onAdminToggle={adminToggleButtonHandler}
              />
            </div>
          </div>
        )}
      </Measure>
      {loginSlidePanelOpen && (
        <div className={styles['login-slide-panel']}>
          <LoginStatus
            horizontalDisplay={false}
            showLoginForm={!showSignUpInLoginSlide}
            showSignupForm={showSignUpInLoginSlide}
            callback={closeLoginSlidePanel}
          />
          <div className={styles['login-slide-panel-close-wrap']}>
            <PushButton
              inputOrButton="button"
              id="login-slide-close-btn"
              colorType="secondary"
              value="close"
              data=""
              size="small"
              onClick={loginSlidePanelToggleButtonHandler}
              styles={{ margin: '0 auto' }}
            >
              <span>Cancel</span>
            </PushButton>
          </div>
        </div>
      )}
    </Fragment>
  );
};

export default Header;
