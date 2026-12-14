import styles from './Register.module.css';
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  registerAUser,
  sign_inAUser,
  addToUserNameMemory,
} from '../../../storage/userDB';
import { authActions } from '../../../store/authSlice';
import GatherToolData from '../../../Hooks/GatherToolData';
import { audioToolDataActions } from '../../../store/audioToolDataSlice';
import usePasswordValidator from '../../../Hooks/usePasswordValidator';
import { validateRegisterInputs } from '../../../Hooks/validateRegisterInputs';

const Register = (props) => {
  const dispatch = useDispatch();
  const { appUserNameMemory } = useSelector((state) => state.toolsData);
  const [user, setUser] = useState({
    userName: '',
    email: '',
    password: '',
  });
  const [loginError, setLoginError] = useState(false);
  const [showLoginError, setShowLoginError] = useState(true);
  const [rememberEmail, setRememberEmail] = useState(false);
  const handleChange = (e) => {
    const { name, value } = e.target;
    const groomedName = name.includes('#') ? name.split('#')[1] : name;
    setUser({
      ...user,
      [groomedName]: value,
    });
  };
  const horizontalDisplay = props.horizontalDisplay ? 'horizontal-display' : '';
  const passwordValidator = usePasswordValidator();

  const inputsValidate = (inputNameObject) =>
    validateRegisterInputs(inputNameObject, passwordValidator);

  const completeSignInProcedures = (res) => {
    setLoginError(false);
    // storage("add", res.data);

    // For Dev use
    // setUserCookie(res.data).then((res) => {
    //   console.log(
    //     "%c --> %cline:55%cres",
    //     "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
    //     "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
    //     "color:#fff;background:rgb(89, 61, 67);padding:3px;border-radius:2px",
    //     res
    //   );
    // });

    dispatch(authActions.logIn(res.data));
    GatherToolData(res.data).then((data) => {
      if (process.env.NODE_ENV === 'development')
        console.log(
          '%c Getting tool data from DB:',
          'color:#fff;background:#028218;padding:14px;border-radius:0 25px 25px 0',
          data,
        );
      dispatch(audioToolDataActions.initState(data));
    });
  };

  const egister = (e) => {
    e.preventDefault();

    const { userName, email, password } = user;

    const inputsValidCheck = inputsValidate({ userName, email, password });
    if (inputsValidCheck.valid) {
        // axios("http://localhost:8000/api/users/auth/register", user)
        registerAUser(user).then((res) => {
          if (res && res.status >= 400) {
            window.DayPilot.alert(
              `There was an error trying to complete the registration process. ${res.message}`,
            );
          }

          sign_inAUser(user)
            .then((res) => {
              if (res && res.hasOwnProperty('status')) {
                if (res.status >= 200 && res.status < 400) {
                  if (rememberEmail) {
                    addToUserNameMemory(user, appUserNameMemory);
                  }
                  completeSignInProcedures(res);
                } else if (res.status === 404) {
                  setLoginError(
                    'There was a problem finding the user database. Make sure you are connected to the internet. Contact the site admin if the problem continues. Error: ' +
                      res.status +
                      ' | ' +
                      res.statusText,
                  );
                  setShowLoginError(true);
                } else if (res.status >= 400) {
                  setLoginError(
                    res.data.message ? res.data.message : res.statusText,
                  );
                  setShowLoginError(true);
                }
              } else if (res && res.hasOwnProperty('data')) {
                setLoginError(false);
                dispatch(authActions.logIn(res.data));
                GatherToolData(res.data).then((data) => {
                  if (process.env.NODE_ENV === 'development')
                    console.log(
                      '%c Getting tool data from DB:',
                      'color:#fff;background:#028218;padding:14px;border-radius:0 25px 25px 0',
                      data,
                    );
                  dispatch(audioToolDataActions.initState(data));
                });
              } else {
                setLoginError(
                  'Unfortunately, something went wrong and we can not figure out what happened.  Please refresh and try again.',
                );
                setShowLoginError(true);
              }
            })
            .catch((err) => {
              setLoginError(err);
              setShowLoginError(true);
            });
        });
      } else {
        setLoginError(inputsValidCheck.message);
        setShowLoginError(true);
      }
  };

  /////////////////////////////////////////
  // BUTTON HANDLERS
  /////////////////////////////////////////
  const errorDisplayButtonHandler = () => {
    setShowLoginError(!showLoginError);
  };

  /////////////////////////////////////////
  // Return
  /////////////////////////////////////////
  return (
    <div
      className={`${styles['registration-container']} ${styles[horizontalDisplay]}`}
    >
      <header className={styles['header']}>
        <h3 className={styles['title']}>Create an account</h3>
        <p className={styles['switch']}>
          Already have one?
          <button
            type="button"
            className={styles['switch-btn']}
            onClick={props.toggleSignupLoginButtonHandler}
          >
            Log in
          </button>
        </p>
      </header>

      <form className={styles['form']} onSubmit={egister} noValidate>
        <label className={styles['field']} htmlFor="apo-register-name">
          <span className={styles['label']}>Name</span>
          <input
            id="apo-register-name"
            type="text"
            name="1#userName"
            value={user.userName}
            onChange={handleChange}
            autoComplete="username"
            placeholder="Your name"
          />
        </label>

        <label className={styles['field']} htmlFor="apo-register-email">
          <span className={styles['label']}>Email</span>
          <input
            id="apo-register-email"
            type="email"
            name="1#email"
            value={user.email}
            onChange={handleChange}
            autoComplete="email"
            placeholder="you@studio.com"
          />
        </label>

        <label className={styles['field']} htmlFor="apo-register-password">
          <span className={styles['label']}>Password</span>
          <input
            id="apo-register-password"
            type="password"
            name="1#password"
            value={user.password}
            onChange={handleChange}
            autoComplete="new-password"
            placeholder="Create a password"
          />
          <span className={styles['hint']}>
            At least 10 characters, with a letter and a number.
          </span>
        </label>

        <label className={styles['remember']} htmlFor="apo-register-remember">
          <input
            id="apo-register-remember"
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
          Create account
        </button>
      </form>
    </div>
  );
};
export default Register;
