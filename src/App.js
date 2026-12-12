import React, { useEffect, useState, Fragment, lazy, Suspense } from "react";
import { Provider, useSelector, useDispatch } from "react-redux";
import { Modal } from "@daypilot/modal";
// import ReactDOM from 'react-dom/client';
import store from "./shared-ui/store/store";
import { ErrorBoundary } from "./shared-ui/Components/ErrorHandling/ErrorBoundary/ErrorBoundary";
import "@fontsource/kodchasan";
import styles from "./App.module.css";
import Home from "./shared-ui/Pages/Home/Home";
import Header from "./shared-ui/Components/Header/Header";
import GatherToolData from "./shared-ui/Hooks/GatherToolData";
import { getUserCookie, deleteUserCookie } from "./shared-ui/storage/userDB";
import { audioToolDataActions } from "./shared-ui/store/audioToolDataSlice";
import { authActions } from "./shared-ui/store/authSlice";
import LocalErrorDisplay from "./shared-ui/Components/ErrorHandling/LocalErrorDisplay/LocalErrorDisplay";
import BarLoader from "./shared-ui/UI/Loaders/BarLoader/BarLoader";
import { loadingRequestsActions } from "./shared-ui/store/loadingRequestsSlice";
import { getAppVersions } from "./shared-ui/storage/versionDB";
import Login from "./shared-ui/Components/User/Login/Login";
import PushButton from "./shared-ui/UI/Buttons/PushButton/PushButton";

const Admin = lazy(() => import("./shared-ui/Components/Admin/Admin"));
const PluginOrganizerApp = () => {
   window.DayPilot = Modal;
   const isDesktopApp = isElectron();
   const dispatch = useDispatch();
   const [user, setUser] = useState(false);
   const [appVersions, setAppVersions] = useState(false);
   // const [rateLimitData, setRateLimitData] = useState(false);
   const { user: userLoggedIn, refreshUser } = useSelector(
      (state) => state.auth
   );
   const [localError, setLocalError] = useState({
      title: null,
      active: false,
      message: null
   });

   const pendingLoadRequests = useSelector(
      (state) => state.loadingRequests.pendingLoadRequests
   );
   const [showLoginModal, setShowLoginModal] = useState(false);
   const makeLoadingRequest = function () {
      return dispatch(loadingRequestsActions.addToLoadRequest());
   };
   const removeLoadingRequest = function () {
      dispatch(loadingRequestsActions.removeFromLoadRequest());
   };

   ////////////////////////////////////////
   /// FUNCTIONALITY
   ////////////////////////////////////////
   // eslint-disable-next-line no-shadow
   const runGatherToolData = (user) => {
      makeLoadingRequest();
      GatherToolData(user)
         .then((data) => {
            if (process.env.NODE_ENV === "development")
               console.log(
                  "%c Getting tool data from DB:",
                  "color:#fff;background:#777;padding:14px;border-radius:0 25px 25px 0",
                  data
               );
            dispatch(audioToolDataActions.initState(data));
         })
         .catch((err) => {
            console.log(
               "%c --> GatherToolData: err: ",
               "color:#fff;background:#ee6f57;padding:3px;border-radius:2px;padding:3px;border-radius:0 25px 25px 0",
               err
            );

            const responseURL =
               Object.hasOwn(err, "request") &&
               Object.hasOwn(err.request, "responseURL")
                  ? err.request.responseURL
                  : "";
            const details =
               (err.status || "") +
               " |" +
               (err.statusText || "") +
               " | " +
               responseURL;

            if (Object.hasOwn(err, "status") && err.status >= 500) {
               setLocalError({
                  active: true,
                  message:
                     " *** " +
                     err.statusText +
                     `***\n\nIt looks like we can not make a connection. Please refresh the browser plus make sure there is an internet connection and  nothing like a firewall of some sort blocking this request.\n\nIt is also possible that the server's security software detected abnormally high traffic between this IP address and the server.  This is nothing anyone did wrong, just a rare occurrence with a highly-secured server. This will clear itself sometime within the next thirty minutes or so.\n\nPlease contact us if you find you are online and this error does not clear within an hour.\n\nSorry for the trouble. 😢`
               });
            } else if (err.status === 401) {
               deleteUserCookie();
               dispatch(authActions.logOut());
               setLocalError({
                  active: true,
                  message:
                     "Your session expired. Please log in again.  -->  " +
                     details
               });
            } else if (err.status === 403) {
               setLocalError({
                  active: true,
                  message:
                     "You do not have permission to do that. You are still logged in.  -->  " +
                     details
               });
            } else if (Object.hasOwn(err, "status")) {
               setLocalError({
                  active: true,
                  message:
                     "Oh no! Something went wrong. Please try again or contact general@glassinteractive.com with the following information if the problem continues -->  " +
                     details
               });
            } else {
               setLocalError({
                  active: true,
                  message:
                     "Oh no! Something went wrong. Please try again or contact general@glassinteractive.com with the following information if the problem continues -->  " +
                     details
               });
            }
         })
         .finally(() => {
            removeLoadingRequest();
         });
   };

   function authUserKey(u) {
      if (!u) return "";
      return String(u._id || u.id || "");
   }

   function isElectron() {
      // Renderer process
      if (
         typeof window !== "undefined" &&
         typeof window.process === "object" &&
         window.process.type === "renderer"
      ) {
         return true;
      }

      // Main process
      if (
         typeof process !== "undefined" &&
         typeof process.versions === "object" &&
         !!process.versions.electron
      ) {
         return true;
      }

      // Detect the user agent when the `nodeIntegration` option is set to true
      if (
         typeof navigator === "object" &&
         typeof navigator.userAgent === "string" &&
         navigator.userAgent.indexOf("Electron") >= 0
      ) {
         return true;
      }

      return false;
   }

   ////////////////////////////////////////
   /// EFFECTS
   ////////////////////////////////////////
   // axios.interceptors.response.use(
   //    (response) => {
   //       setRateLimitData({
   //          remaining: response.headers["ratelimit-remaining"],
   //          limit: response.headers["ratelimit-limit"]
   //       });

   //       return response;
   //    },

   //    (error) => {
   //       return Promise.reject(error);
   //    }
   // );

   useEffect(() => {
      getAppVersions()
         .then((data) => {
            setAppVersions(data);
         })
         .catch((e) => {
            console.log("ERROR --->", e);
         });
   }, [isDesktopApp]);

   useEffect(() => {
      getUserCookie()
         .then((res) => {
            if (res.status >= 400 || !res.data.user) {
               runGatherToolData();
            } else {
               setUser(res.data.user);
            }
         })
         .catch((err) => {
            console.log(
               "%c --> GatherToolData: err: ",
               "color:#fff;background:#ee6f57;padding:3px;border-radius:2px;padding:3px;border-radius:0 25px 25px 0",
               err
            );
            setLocalError({
               active: true,
               message: " An error: " + err.toString()
            });
         });
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [refreshUser]);

   useEffect(() => {
      if (user) {
         dispatch(authActions.logIn(user));
         runGatherToolData(user);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [authUserKey(user), dispatch]);

   useEffect(() => {
      if (!userLoggedIn) {
         setUser(function (prev) {
            return prev ? false : prev;
         });
         return;
      }
      setUser(function (prev) {
         return authUserKey(prev) === authUserKey(userLoggedIn)
            ? prev
            : userLoggedIn;
      });
   }, [userLoggedIn]);

   // useEffect(() => {
   //    if (process.env.NODE_ENV === "development")
   //       console.log(
   //          "%c --> %cline:184%crateLimitData",
   //          "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
   //          "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
   //          "color:#fff;background:rgb(153, 80, 84);padding:3px;border-radius:2px",
   //          rateLimitData
   //       );
   //    const rateLimitConcernMessage = `For some reason, the server has reported more than expected traffic from this IP address. You are not doing anything wrong, but we have a security feature on our servers to prevent others from doing bad things on the server.\n\nEven though you are not a problem, the server might need make this IP address wait a bit if the rate limit is exceeded. If this happens, please just give it 30-60 minutes and hop back on.\n\nSorry if this causes you any trouble. 😢`;

   //    if (
   //       (rateLimitData.remaining < 30 &&
   //          rateLimitData.remaining > 10 &&
   //          localError.message !== rateLimitConcernMessage) ||
   //       (rateLimitData.remaining <= 10 && rateLimitData.remaining > 0)
   //    )
   //       setLocalError({
   //          title: "Not a big deal, but...",
   //          active: true,
   //          message: rateLimitConcernMessage
   //       });

   //    if (process.env.NODE_ENV === "development")
   //       console.log(
   //          "%c --> %cline:190%crateLimitData.remaining <= 0",
   //          "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
   //          "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
   //          "color:#fff;background:rgb(89, 61, 67);padding:3px;border-radius:2px",
   //          rateLimitData.remaining <= 0
   //       );
   //    if (
   //       rateLimitData.remaining &&
   //       rateLimitData.remaining <= 5 &&
   //       rateLimitData.remaining &&
   //       rateLimitData.remaining >= 0
   //    )
   //       setLocalError({
   //          active: true,
   //          message:
   //             "It looks like the browser has exceeded the traffic limit to the server.\n\nThis is not anything you did, just some security software that is concerned. Wait a bit and you should be back in action.\n\nSorry for the trouble 😢"
   //       });
   //    // window.DayPilot.alert(
   //    //   "It looks like the browser has exceeded the traffic limit to the server. This is not anything you did, just some security software that is concerned. Wait a bit and you should be back in action.\n\nSorry for the trouble :("
   //    // );
   // }, [rateLimitData]);

   // useEffect(() => {
   //    if (process.env.NODE_ENV === "development")
   //       console.log(
   //          "%c --> %cline:138%cloadingRequests",
   //          "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
   //          "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
   //          "color:#fff;background:rgb(222, 125, 44);padding:3px;border-radius:2px",
   //          pendingLoadRequests
   //       );
   // }, [pendingLoadRequests]);

   ////////////////////////////////////////
   /// HANDLERS
   ////////////////////////////////////////
   const localErrorButtonHandler = () => {
      setLocalError((prev) => ({
         ...prev,
         active: false
      }));
   };

   const loginSlidePanelToggleButtonHandler = () => {
      setShowLoginModal(false);
   };

   ////////////////////////////////////////
   /// OUTPUT
   ////////////////////////////////////////
   // return (
   //   <div>
   //     <Provider store={store}>
   //       <ErrorBoundary>
   //         <h1>Test</h1>
   //         <Header />
   //         <Home />
   //       </ErrorBoundary>
   //     </Provider>
   //   </div>
   // );

   return (
      <Provider store={store}>
         <div
            className={
               styles["app-container"] +
               " " +
               "app-container" +
               " " +
               (isDesktopApp ? " desktop-version" : " web-version")
            }
         >
            <div
               key="error-wrapper"
               className={
                  styles["error-wrapper"] +
                  " " +
                  "error-wrapper" +
                  " " +
                  (localError.active && styles["error-active"])
               }
            >
               <button
                  type="button"
                  key="error-close-button"
                  className={styles["error-close-button"]}
                  onClick={localErrorButtonHandler}
                  aria-label="Dismiss error"
               >
                  ×
               </button>
               {localError.active && (
                  <LocalErrorDisplay
                     key="local-error-message"
                     message={localError.message}
                     title={localError.title}
                  />
               )}
            </div>
            <ErrorBoundary key="header-error-boundary">
               <Header key="header" />
            </ErrorBoundary>
            {user.isAdmin && appVersions && (
               <Fragment key="fragment-global-admin">
                  <div className={styles["admin-notice"]}>
                     <h3>GLOBAL ADMIN MODE</h3>
                  </div>

                  <Suspense fallback={<BarLoader />}>
                     <Admin
                        key="admin"
                        user={user}
                        appVersions={appVersions}
                        isDesktopApp={isDesktopApp}
                     />
                  </Suspense>
               </Fragment>
            )}
            {showLoginModal && (
               <div className={`${styles["login-slide-panel"]} `}>
                  <Login
                  // toggleSignupLoginButtonHandler={toggleSignupLoginButtonHandler}

                  // signUpButtonStyles={props.signUpButtonStyles}
                  // callback={callback}
                  />
                  <div className={`${styles["login-slide-panel-close-wrap"]} `}>
                     <PushButton
                        inputOrButton="button"
                        id="create-entry-btn"
                        colorType="secondary"
                        value="close"
                        data=""
                        size="small"
                        onClick={loginSlidePanelToggleButtonHandler}
                        styles={{ margin: "0 auto" }}
                     >
                        <span>Cancel</span>
                     </PushButton>
                  </div>
               </div>
            )}
            <div
               key="content-container"
               className={styles["content-container"] + " content-container"}
            >
               {/* !toolsData.allTools && <BarLoader />*/}
               <ErrorBoundary key="home-error-boundary">
                  {pendingLoadRequests > 0 && (
                     <div key="loader" className={styles["loader-wrap"]}>
                        <BarLoader />
                     </div>
                  )}

                  <Home
                     key="home"
                     isDesktopApp={isDesktopApp}
                     appVersions={appVersions}
                  />
               </ErrorBoundary>
            </div>
         </div>
      </Provider>
   );
};

export default PluginOrganizerApp;
