import { useState } from "react";
import styles from "./Home.module.css";
import CardPrimary from "../../UI/Cards/CardPrimary/CardPrimary";
import CardPrimaryLarge from "../../UI/Cards/CardPrimaryLarge/CardPrimaryLarge";
import CardSecondary from "../../UI/Cards/CardSecondary/CardSecondary";
import AddATool from "../../Components/AddATool/AddATool";
import FilterTools from "../../Components/FilterTools/FilterTools";
import ToolsRowsList from "../../Components/ToolsRows/ToolsRowsList/ToolsRowsList";
import OutputControls from "../../Components/OutputControls/OutputControls";
import Footer from "../../Components/Footer/Footer";
import BottomNavBar from "../../Components/BottomNavBar/BottomNavBar";
import { ErrorBoundary } from "../../Components/ErrorHandling/ErrorBoundary/ErrorBoundary";
import MobileSlideContainer from "../../UI/MobileSlideContainer/MobileSlideContainer";
import PushButton from "../../UI/Buttons/PushButton/PushButton";
import {
   compareAppVersions,
   dateAIsLaterThanB,
   isNewerAppVersion,
   releaseDateHasArrived
} from "../../Hooks/utility";
import storage from "../../storage/storage";

const Home = ({ appVersions, isDesktopApp }) => {
   if (!appVersions) {
      appVersions = {
         desktopVersionMsg: "",
         desktopVersion: "",
         desktopVersionDownloadLink: "",
         desktopVersionReleaseDate: "",
         localData: ""
      };
   }

   const {
      desktopVersionMsg,
      desktopVersion,
      desktopVersionDownloadLink,
      desktopVersionReleaseDate,
      localData
   } = appVersions;

   const [toolListTopRef, setToolListTopRef] = useState();
   const [showVersionAlert, setShowVersionAlert] = useState(true);
   const localVersionNumber =
      localData && typeof localData.versionNumber === "string"
         ? localData.versionNumber
         : "";
   const desktopReleaseIsLive = releaseDateHasArrived(
      desktopVersionReleaseDate
   );
   const newVersionIsReady =
      Boolean(isDesktopApp) &&
      isNewerAppVersion(desktopVersion, localVersionNumber) &&
      desktopReleaseIsLive;
   const offerDesktopDownload =
      !isDesktopApp &&
      Boolean(desktopVersionDownloadLink) &&
      desktopReleaseIsLive;
   const savedVersionDelayObj = storage("GET", false, "apo-version-delay");
   let userRequestedVersionDelay = false;

   if (
      savedVersionDelayObj &&
      Object.hasOwn(savedVersionDelayObj, "delayType")
   ) {
      if (
         savedVersionDelayObj.delayType === "time" &&
         Object.hasOwn(savedVersionDelayObj, "threshold") &&
         dateAIsLaterThanB(savedVersionDelayObj.threshold, new Date())
      )
         userRequestedVersionDelay = true;
      if (
         savedVersionDelayObj.delayType === "release" &&
         Object.hasOwn(savedVersionDelayObj, "threshold") &&
         compareAppVersions(savedVersionDelayObj.threshold, desktopVersion) >= 0
      )
         userRequestedVersionDelay = true;
   }

   const handleCloseVersionAlert = () => {
      setShowVersionAlert(false);
   };
   const handleCloseAlertForWeek = () => {
      var firstDay = new Date();
      var weekFromToday = new Date(
         firstDay.getTime() + 7 * 24 * 60 * 60 * 1000
      );

      storage(
         "ADD",
         {
            delayType: "time",
            threshold: weekFromToday
         },
         "apo-version-delay"
      );
      setShowVersionAlert(false);
      window.DayPilot.alert(
         "Next week the update notice will come back as a friendly reminder.<br/><br/>NOTE: Update info and the download link will still be in the footer of this app."
      );
   };

   const handleDesktopVersionLinkButton = () => {
      if (!desktopVersionDownloadLink) return;
      var a = document.createElement("a");
      a.target = "_blank";
      a.href = desktopVersionDownloadLink;
      a.click();
   };

   const handleIgnoreVersion = () => {
      window.DayPilot.confirm(
         'Are you sure you want to skip this update?<br/><br/>If so, you will miss out on enhancements and new solutions. The "Remind Me in a Week" button is a better option if you can\'t update right now.<br/><br/>While it is not recommended, if you are rockin\' this just fine and don\'t feel like dealing an update right now, click the "OK"(or "CONFIRM") button below and the alert will not appear again until the next version is released.<br/><br/>NOTE: Update info and the download link will still be in the footer of this app.<br/><br/>Click "CANCEL" to keep the alert as a reminder.'
      )
         .then(function (args) {
            if (!args.canceled) {
               {
                  storage(
                     "ADD",
                     {
                        delayType: "release",
                        threshold: desktopVersion
                     },
                     "apo-version-delay"
                  );
                  setShowVersionAlert(false);
               }
            }
         })
         .catch((e) => {
            console.log("Error: " + e);
         });
   };

   return (
      <div key="home-page" className={styles["home-page"] + " " + "home-page"}>
         <div
            key="column-one"
            className={`${styles.column} ${styles["column-one"]} `}
         >
            <div
               key="show-on-small-screens-1"
               className={styles["show-on-small-screens"]}
            >
               <MobileSlideContainer name="Filters">
                  <CardSecondary
                     key={"FilterTools"}
                     styles={{
                        flexBasis: "223px",
                        margin: " 0",
                        minWidth: "223px",
                        maxWidth: "223px",
                        width: "223px",
                        position: "sticky",
                        height: "calc(100vh - 39px)",
                        overflowY: "auto",
                        top: "0",
                        paddingBottom: "7em",
                        borderRadius: "var(--apo-radius-md) var(--apo-radius-md) 0 0"
                     }}
                  >
                     <ErrorBoundary>
                        <FilterTools />
                     </ErrorBoundary>
                  </CardSecondary>
               </MobileSlideContainer>
            </div>
            <div
               key="hide-on-small-screens-1"
               className={styles["hide-on-small-screens"]}
            >
               <CardSecondary
                  key={"FilterTools"}
                  styles={{
                     flexBasis: "223px",
                     margin: " 0",
                     minWidth: "223px",
                     maxWidth: "223px",
                     width: "223px",
                     position: "sticky",
                     height: "calc(100vh - 39px)",
                     overflowY: "auto",
                     top: "38px",
                     paddingBottom: "7em",
                     borderRadius: "var(--apo-radius-md) var(--apo-radius-md) 0 0"
                  }}
               >
                  <ErrorBoundary>
                     <FilterTools />
                  </ErrorBoundary>
               </CardSecondary>
            </div>
         </div>
         <div
            key="column-two"
            className={`${styles["column"]} ${styles["column-two"]} `}
         >
            <CardPrimaryLarge key={"ToolsRowsList"}>
               <ErrorBoundary>
                  {(newVersionIsReady || offerDesktopDownload) &&
                     !(isDesktopApp && userRequestedVersionDelay) &&
                     showVersionAlert && (
                        <div
                           key="version-wrapper"
                           className={
                              styles["new-version-alert"] + " " + desktopVersion
                           }
                        >
                           <ul
                              className={`${styles["update-version-text-container"]} ${styles["column-two"]} `}
                           >
                              <ul>
                                 <h3>
                                    {isDesktopApp
                                       ? "A New Version is Available!"
                                       : "Get the Desktop App"}
                                 </h3>
                                 {desktopVersionMsg && (
                                    <li>
                                       <h4>{desktopVersionMsg}</h4>
                                    </li>
                                 )}
                                 <li>
                                    {isDesktopApp
                                       ? "Newest version available: "
                                       : "Desktop version: "}
                                    {desktopVersion}
                                 </li>

                                 {desktopVersionReleaseDate && (
                                    <li>
                                       Release Date: {desktopVersionReleaseDate}
                                    </li>
                                 )}
                                 {isDesktopApp && (
                                    <li>
                                       Version currently installed:{" "}
                                       {localVersionNumber}
                                    </li>
                                 )}
                                 <li>
                                    <PushButton
                                       inputOrButton="button"
                                       id="create-entry-btn"
                                       colorType=""
                                       value="download-new-version"
                                       data=""
                                       size="large"
                                       styles={{
                                          margin: "1em auto",
                                          borderRadius: 'var(--apo-radius-control)',
                                          padding: " 0.75em 3em",
                                          fontVariant: "small-caps",
                                          minWidth: "min-content",
                                          flexBasis: "40%",
                                          flexGrow: " 1",
                                          background:
                                             "var(--apo-button-background-version-download)",
                                          color: "var(--apo-button-text-version-download)"
                                       }}
                                       onClick={handleDesktopVersionLinkButton}
                                    >
                                       {isDesktopApp
                                          ? "Click to Download the new version now!"
                                          : "Download the desktop app"}
                                    </PushButton>
                                 </li>
                              </ul>
                           </ul>
                           <div
                              key="version-button-wrapper"
                              className={
                                 styles["new-version-alert-button-container"] +
                                 " " +
                                 desktopVersion
                              }
                           >
                              <PushButton
                                 inputOrButton="button"
                                 id="create-entry-btn"
                                 colorType=""
                                 value="remind-me-later"
                                 data=""
                                 size="medium"
                                 styles={{
                                    margin: "0 auto",
                                    borderRadius: 'var(--apo-radius-control)',
                                    padding: " 0.75em 3em",
                                    fontVariant: "small-caps",
                                    minWidth: "min-content",
                                    flexBasis: "40%",
                                    flexGrow: " 1"
                                 }}
                                 onClick={handleCloseVersionAlert}
                              >
                                 {isDesktopApp ? "Remind Me Later" : "Dismiss"}
                              </PushButton>
                              {isDesktopApp && (
                                 <PushButton
                                    inputOrButton="button"
                                    id="create-entry-btn"
                                    colorType=""
                                    value="remind-me-later"
                                    data=""
                                    size="medium"
                                    styles={{
                                       margin: "0 auto",
                                       borderRadius: 'var(--apo-radius-control)',
                                       padding: " 0.75em 3em",
                                       fontVariant: "small-caps",
                                       minWidth: "min-content",
                                       flexBasis: "40%",
                                       flexGrow: " 1"
                                    }}
                                    onClick={handleCloseAlertForWeek}
                                 >
                                    Remind Me in a Week
                                 </PushButton>
                              )}
                              {isDesktopApp && (
                                 <PushButton
                                    inputOrButton="button"
                                    id="create-entry-btn"
                                    colorType=""
                                    value="remind-me-later"
                                    data=""
                                    size="medium"
                                    styles={{
                                       margin: "0 auto",
                                       borderRadius: 'var(--apo-radius-control)',
                                       padding: " 0.75em 3em",
                                       fontVariant: "small-caps",
                                       minWidth: "min-content",
                                       flexBasis: "40%",
                                       flexGrow: " 1"
                                    }}
                                    onClick={handleIgnoreVersion}
                                 >
                                    Skip this Release
                                 </PushButton>
                              )}
                           </div>
                        </div>
                     )}
                  <ToolsRowsList
                     setToolListTopRef={setToolListTopRef}
                     isDesktopApp={isDesktopApp}
                     desktopVersionDownloadLink={desktopVersionDownloadLink}
                  />
               </ErrorBoundary>
            </CardPrimaryLarge>
            <CardSecondary key={"AddATool-1"} styles={{}}>
               <ErrorBoundary>
                  <AddATool />
               </ErrorBoundary>
            </CardSecondary>
            <CardPrimary key={"OutputControls"} styles={{}}>
               <ErrorBoundary>
                  <OutputControls />
               </ErrorBoundary>
            </CardPrimary>
            <CardSecondary key={"AddATool-2"} styles={{}}>
               <ErrorBoundary>
                  <Footer
                     isDesktopApp={isDesktopApp}
                     appVersions={appVersions}
                     newVersionIsReady={newVersionIsReady}
                     showVersionAlert={showVersionAlert}
                     desktopVersionDownloadLink={desktopVersionDownloadLink}
                     handleDesktopVersionLinkButton={
                        handleDesktopVersionLinkButton
                     }
                  />
               </ErrorBoundary>
            </CardSecondary>
            <div className={styles["bottom-navbar-wrap"]}>
               <BottomNavBar />
            </div>
         </div>
      </div>
   );
};

export default Home;
