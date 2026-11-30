import { useState, useEffect } from "react";
import Styles from "./AppThemeSwitcher.module.css";
import storage from "../../storage/storage";
import "./appColorThemes/appColorThemeOne.css";
import "./appColorThemes/appColorThemeTwo.css";
import "../../designSystem.css";

const themeOptions = {
   themeOne: "Steel Theme",
   themeTwo: "Night Theme"
};
const defaultTheme = "themeOne";

function applyBodyTheme(theme) {
   Object.keys(themeOptions).forEach((key) => {
      document.body.classList.remove(key);
   });
   document.body.classList.add(theme);
}

const AppThemeSwitcher = () => {
   const [savedTheme, setSavedTheme] = useState(defaultTheme);

   const handleThemeChange = (e) => {
      const theme = e.target.value;
      applyBodyTheme(theme);
      setSavedTheme(theme);
      storage("ADD", { appTheme: theme }, "appTheme", false);
   };

   useEffect(() => {
      let cancelled = false;
      Promise.resolve(storage("GET", {}, "appTheme")).then((themeSelection) => {
         if (cancelled) return;
         const theme =
            themeSelection && themeOptions[themeSelection.appTheme]
               ? themeSelection.appTheme
               : defaultTheme;
         applyBodyTheme(theme);
         setSavedTheme(theme);
      });
      return () => {
         cancelled = true;
      };
   }, []);

   return (
      <div>
         <div className={Styles["button-wrap"]}>
            <select name="theme" value={savedTheme} onChange={handleThemeChange}>
               {Object.entries(themeOptions).map((entry) => (
                  <option key={entry[0]} value={entry[0]}>
                     {entry[1]}
                  </option>
               ))}
            </select>
         </div>
      </div>
   );
};

export default AppThemeSwitcher;
