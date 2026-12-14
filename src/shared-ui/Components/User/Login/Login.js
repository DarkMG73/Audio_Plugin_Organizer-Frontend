import styles from './Login.module.css';
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  sign_inAUser,
  setUserCookie,
  addToUserNameMemory,
  requestPasswordReset,
} from '../../../storage/userDB';
import { authActions } from '../../../store/authSlice';
import GatherToolData from '../../../Hooks/GatherToolData';
import { audioToolDataActions } from '../../../store/audioToolDataSlice';
import { loadingRequestsActions } from '../../../store/loadingRequestsSlice';

const Login = (props) => {
  const { appUserNameMemory } = useSelector((state) => state.toolsData);
  const rememberedEmails = Array.isArray(appUserNameMemory)
    ? appUserNameMemory.filter(Boolean)
    : [];
  const [user, setUser] = useState({
    email: rememberedEmails[0] || '',
    password: '',
  });
  const callback = props.callback;
  const [loginError, seLoginError] = useState(false);
  const [showLoginError, setShowLoginError] = useState(true);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState(rememberedEmails[0] || '');
  const [resetSending, setResetSending] = useState(false);
  const [resetNotice, setResetNotice] = useState('');
  const [rememberEmail, setRememberEmail] = useState(false);
  const dispatch = useDispatch();
  const horizontalDisplay = props.horizontalDisplay ? 'horizontal-display' : '';

  const makeLoadingRequest = function () {
    return dispatch(loadingRequestsActions.addToLoadRequest());
  };
  const removeLoadingRequest = function () {
    dispatch(loadingRequestsActions.removeFromLoadRequest());
  };
  const completeSignInProcedures = (res) => {
    if (process.env.NODE_ENV === 'development')
      console.log(
        '%c --> %cline:27%ccompleteSignInProcedures',
        'color:#fff;background:#ee6f57;padding:3px;border-radius:2px',
        'color:#fff;background:#1f3c88;padding:3px;border-radius:2px',
        'color:#fff;background:rgb(3, 38, 58);padding:3px;border-radius:2px',
      );
    seLoginError(false);
    makeLoadingRequest();
    // storage("add", res.data);

    setUserCookie(res.data).then((res) => {
      if (process.env.NODE_ENV === 'development')
        console.log(
          '%c --> %cline:55%cres',
          'color:#fff;background:#ee6f57;padding:3px;border-radius:2px',
          'color:#fff;background:#1f3c88;padding:3px;border-radius:2px',
          'color:#fff;background:rgb(89, 61, 67);padding:3px;border-radius:2px',
          res,
        );
    });

    dispatch(authActions.logIn(res.data));

    GatherToolData(res.data)
      .then((data) => {
        if (process.env.NODE_ENV === 'development')
          console.log(
            '%c Getting tool data from DB:',
            'color:#fff;background:#028218;padding:14px;border-radius:0 25px 25px 0',
            data,
          );
        dispatch(audioToolDataActions.initState(data));
      })
      .finally(() => {
        removeLoadingRequest();
      });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const groomedName = name.includes('#') ? name.split('#')[1] : name;
    setUser({
      ...user,
      [groomedName]: value,
    });
  };

  const errorDisplayButtonHandler = () => {
    setShowLoginError(!showLoginError);
  };

  const requestNewPasswordButtonHandler = (e) => {
    e.preventDefault();
    setResetEmail(user.email || '');
    setResetNotice('');
    setShowForgotPassword(true);
  };

  const closeForgotPassword = () => {
    setShowForgotPassword(false);
    setResetSending(false);
    setResetNotice('');
  };

  const submitForgotPassword = (e) => {
    e.preventDefault();
    const email = String(resetEmail || '').trim();
    if (!email) {
      setResetNotice('Enter the email address for your account.');
      return;
    }
    setResetSending(true);
    requestPasswordReset(email)
      .then((res) => {
        if (res && res.status >= 200 && res.status < 400) {
          setResetNotice(
            'If that email is registered, a reset link was sent. Check your inbox and spam folder.',
          );
          return;
        }
        setResetNotice(
          'Could not reach the server. Check your connection and try again.',
        );
      })
      .catch(() => {
        setResetNotice(
          'Could not reach the server. Check your connection and try again.',
        );
      })
      .finally(() => {
        setResetSending(false);
      });
  };

  //Login function
  const submitLogin = (e) => {
    e.preventDefault();
    const { email, password } = user;

    if (email && password) {
      makeLoadingRequest();
      // axios("http://localhost:8000/api/users/auth/register", user)
      sign_inAUser(user)
        .then((res) => {
          console.log(
            '%c --> %cline:158%cres',
            'color:#fff;background:#ee6f57;padding:3px;border-radius:2px',
            'color:#fff;background:#1f3c88;padding:3px;border-radius:2px',
            'color:#fff;background:rgb(229, 187, 129);padding:3px;border-radius:2px',
            res,
          );
          console.log(
            '%c --> %cline:158%cres.hasOwnProperty(status)',
            'color:#fff;background:#ee6f57;padding:3px;border-radius:2px',
            'color:#fff;background:#1f3c88;padding:3px;border-radius:2px',
            'color:#fff;background:rgb(248, 214, 110);padding:3px;border-radius:2px',
            res.hasOwnProperty('status'),
          );
          console.log(
            '%c --> %cline:174%cres.hasOwnProperty(XMLHttpRequest)',
            'color:#fff;background:#ee6f57;padding:3px;border-radius:2px',
            'color:#fff;background:#1f3c88;padding:3px;border-radius:2px',
            'color:#fff;background:rgb(96, 143, 159);padding:3px;border-radius:2px',
            res.hasOwnProperty('XMLHttpRequest'),
          );

          if (res && res.hasOwnProperty('status')) {
            console.log(
              '%c --> %cline:165%cres.hasOwnProperty(status)',
              'color:#fff;background:#ee6f57;padding:3px;border-radius:2px',
              'color:#fff;background:#1f3c88;padding:3px;border-radius:2px',
              'color:#fff;background:rgb(248, 214, 110);padding:3px;border-radius:2px',
              res.hasOwnProperty('status'),
            );

            if (res.status >= 200 && res.status < 400) {
              if (rememberEmail) {
                addToUserNameMemory(user, appUserNameMemory);
              }
              if (callback) callback();
              completeSignInProcedures(res);
            } else if (res.status === 0 || res.status === 404) {
              seLoginError(
                'There was a problem finding the user database. Make sure you are connected to the internet. Contact the site admin if the problem continues. Error: ' +
                  res.status +
                  ' | ' +
                  res.statusText,
              );
              setShowLoginError(true);
            } else if (res.status >= 400) {
              let groomedErrorMessage =
                'No error message given| Status is ' + res.status;
              if (res.hasOwnProperty('data')) {
                if (res.data.hasOwnProperty('message'))
                  groomedErrorMessage = res.data.message;
                if (res.data.hasOwnProperty('statusText'))
                  groomedErrorMessage = res.statusText;
              }
              seLoginError(groomedErrorMessage);
              setShowLoginError(true);
            }
          } else if (res && res.hasOwnProperty('data')) {
            if (res.data) {
              console.log(
                '%c --> %cline:209%cres.data',
                'color:#fff;background:#ee6f57;padding:3px;border-radius:2px',
                'color:#fff;background:#1f3c88;padding:3px;border-radius:2px',
                'color:#fff;background:rgb(118, 77, 57);padding:3px;border-radius:2px',
                res.data,
              );
              console.log(
                '%c --> %cline:189%c SIGN IN res.hasOwnProperty(data)',
                'color:#fff;background:#ee6f57;padding:3px;border-radius:2px',
                'color:#fff;background:#1f3c88;padding:3px;border-radius:2px',
                'color:#fff;background:rgb(114, 83, 52);padding:3px;border-radius:2px',
                res.hasOwnProperty('data'),
              );
              if (rememberEmail) {
                addToUserNameMemory(user, appUserNameMemory);
              }
              if (callback) callback();
              completeSignInProcedures(res);
            } else {
              seLoginError(
                'There was a problem finding the user database. Make sure you are connected to the internet. Contact the site admin if the problem continues. Error: ' +
                  res.status +
                  ' | ' +
                  res.statusText,
              );
              setShowLoginError(true);
            }
          } else {
            seLoginError(
              'Unfortunately, something went wrong and we can not figure out what happened.  Please refresh and try again.',
            );
            setShowLoginError(true);
          }
        })
        .catch((err) => {
          seLoginError(err);
          setShowLoginError(true);
        })
        .finally(() => {
          removeLoadingRequest();
        });
    } else {
      seLoginError(
        'Either the email or password is not meeting the requirements. Please fix and try again.',
      );
      setShowLoginError(true);
    }
  };

  if (loginError) console.log('loginError', loginError);

  return (
    <div
      className={styles['login-container'] + ' ' + styles[horizontalDisplay]}
    >
      <header className={styles['header']}>
        <h3 className={styles['title']}>
          {showForgotPassword ? 'Reset password' : 'Log in'}
        </h3>
        {showForgotPassword ? (
          <p className={styles['switch']}>
            <button
              type="button"
              className={styles['switch-btn'] + ' ' + styles['back-btn']}
              onClick={closeForgotPassword}
            >
              <svg
                className={styles['back-icon']}
                viewBox="0 0 16 16"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M10.2 2.4 4.6 8l5.6 5.6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Back to log in
            </button>
          </p>
        ) : (
          <p className={styles['switch']}>
            New here?
            <button
              type="button"
              className={styles['switch-btn']}
              onClick={props.toggleSignupLoginButtonHandler}
            >
              Create an account
            </button>
          </p>
        )}
      </header>

      {showForgotPassword ? (
        <form
          className={styles['form']}
          onSubmit={submitForgotPassword}
          noValidate
        >
          <p className={styles['help']}>
            Enter the email address for your account. If it is registered, we
            will send a reset link.
          </p>
          <label className={styles['field']} htmlFor="apo-login-reset-email">
            <span className={styles['label']}>Email</span>
            <input
              id="apo-login-reset-email"
              type="email"
              name="resetEmail"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              autoComplete="username"
              placeholder="you@studio.com"
              required
            />
          </label>
          {resetNotice && (
            <p className={styles['notice']} role="status">
              {resetNotice}
            </p>
          )}
          <button
            type="submit"
            className={styles['submit']}
            disabled={resetSending}
          >
            {resetSending ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      ) : (
      <form className={styles['form']} onSubmit={submitLogin} noValidate>
        <label className={styles['field']} htmlFor="apo-login-email">
          <span className={styles['label']}>Email</span>
          <input
            id="apo-login-email"
            type="email"
            name="1#email"
            value={user.email}
            onChange={handleChange}
            autoComplete="username"
            placeholder="you@studio.com"
            list="login-email-memory"
          />
        </label>
        {rememberedEmails.length > 0 && (
          <datalist id="login-email-memory">
            {rememberedEmails.map((email) => (
              <option key={email} value={email} />
            ))}
          </datalist>
        )}

        <label className={styles['field']} htmlFor="apo-login-password">
          <span className={styles['label-row']}>
            <span className={styles['label']}>Password</span>
            <button
              type="button"
              className={styles['text-btn']}
              onClick={requestNewPasswordButtonHandler}
            >
              Forgot password?
            </button>
          </span>
          <input
            id="apo-login-password"
            type="password"
            name="1#password"
            value={user.password}
            onChange={handleChange}
            autoComplete="current-password"
            placeholder="Your password"
          />
        </label>

        <label className={styles['remember']} htmlFor="apo-login-remember">
          <input
            id="apo-login-remember"
            type="checkbox"
            checked={rememberEmail}
            onChange={(e) => setRememberEmail(e.target.checked)}
          />
          <span>Remember this email on this device</span>
        </label>

        {loginError && showLoginError && (
          <div className={styles['error']} role="alert">
            <p>
              {String(loginError).replace(/<br\s*\/?>/gi, '\n')}
            </p>
            <button
              type="button"
              className={styles['error-close']}
              onClick={errorDisplayButtonHandler}
            >
              Dismiss
            </button>
          </div>
        )}

        <button type="submit" className={styles['submit']}>
          Log in
        </button>
      </form>
      )}
    </div>
  );
};
export default Login;
