import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import styles from "./PluginSearch.module.css";
import DisplayFormatSelector from "./DisplayFormatSelector";
import { audioToolDataActions } from "../../store/audioToolDataSlice";
import { hasActiveFilters } from "../../Hooks/SetFilteredToolList";
import { FILTER_DEBOUNCE_MS } from "../../Hooks/useDebouncedValue";

function extraFilterChips(currentFilters) {
   const chips = [];
   const skip = new Set(["favorite", "rating", "status"]);
   Object.entries(currentFilters || {}).forEach(([topic, values]) => {
      if (skip.has(topic)) return;
      if (!Array.isArray(values) || values.length === 0) return;
      if (topic === "oversampling") {
         chips.push({ key: "oversampling", label: "Oversampling" });
         return;
      }
      values.forEach((value) => {
         chips.push({ key: `${topic}-${value}`, label: String(value) });
      });
   });
   return chips;
}

function PluginSearch({
   displayFormat,
   onDisplayFormatChange,
   openAll,
   onToggleOpenAll,
   showLayoutControls,
   scanOpen,
   onToggleScan,
   isDesktopApp
}) {
   const dispatch = useDispatch();
   const inputRef = useRef(null);
   const { allTools, currentFilters, filteredToolsIds, searchQuery } =
      useSelector((state) => state.toolsData);
   const user = useSelector((state) => state.auth.user);
   const catalogName = user ? "My library" : "Master catalog";
   const headerBottom = useSelector((state) => {
      const header = state.elementDimensions.header;
      return header && typeof header.bottom === "number" ? header.bottom : null;
   });
   const [draft, setDraft] = useState(searchQuery || "");
   const stickyTop =
      headerBottom == null ? undefined : Math.max(0, Math.round(headerBottom));

   const totalCount = allTools
      ? Object.values(allTools).filter((tool) => tool && tool._id !== "error")
           .length
      : 0;
   const filtersOn = hasActiveFilters(currentFilters, searchQuery);
   const visibleCount = filtersOn
      ? (filteredToolsIds || []).length
      : totalCount;
   const extraChips = extraFilterChips(currentFilters);

   useEffect(() => {
      setDraft(searchQuery || "");
   }, [searchQuery]);

   useEffect(() => {
      const handle = setTimeout(() => {
         if ((searchQuery || "") !== draft) {
            dispatch(audioToolDataActions.setSearchQuery(draft));
         }
      }, FILTER_DEBOUNCE_MS);
      return () => clearTimeout(handle);
   }, [draft, dispatch, searchQuery]);

   useEffect(() => {
      const layoutByCode = {
         Digit1: "essentials",
         Digit2: "full",
         Digit3: "list",
         Digit4: "compact"
      };
      const onKeyDown = (event) => {
         const key = event.key;
         const isSearchChord =
            (event.metaKey || event.ctrlKey) && key.toLowerCase() === "k";
         const isSlash =
            key === "/" &&
            event.target.tagName !== "INPUT" &&
            event.target.tagName !== "TEXTAREA";
         if (
            event.altKey &&
            !event.metaKey &&
            !event.ctrlKey &&
            layoutByCode[event.code] &&
            typeof onDisplayFormatChange === "function"
         ) {
            event.preventDefault();
            onDisplayFormatChange(layoutByCode[event.code]);
            return;
         }
         if (!isSearchChord && !isSlash) return;
         event.preventDefault();
         inputRef.current?.focus();
         inputRef.current?.select();
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
   }, [onDisplayFormatChange]);

   const toggleFavorite = () => {
      const isOn = (currentFilters?.favorite || []).length > 0;
      dispatch(
         audioToolDataActions.setFilterValues({
            type: "favorite",
            values: isOn ? [] : [true]
         })
      );
   };

   const toggleRated = () => {
      const isOn = (currentFilters?.rating || []).some(
         (value) => Number(value) >= 4
      );
      dispatch(
         audioToolDataActions.setFilterValues({
            type: "rating",
            values: isOn ? [] : [4]
         })
      );
   };

   const toggleActive = () => {
      const values = currentFilters?.status || [];
      const isOn = values.some(
         (value) => String(value).toLowerCase() === "active"
      );
      dispatch(
         audioToolDataActions.setFilterValues({
            type: "status",
            values: isOn ? [] : ["Active"]
         })
      );
   };

   const clearAll = () => {
      setDraft("");
      dispatch(audioToolDataActions.clearAllFilters());
   };

   return (
      <div
         className={styles.wrap}
         style={stickyTop != null ? { top: stickyTop } : undefined}
      >
         <div className={styles.primaryRow}>
            <div className={styles.searchCluster}>
               <label className={styles.srOnly} htmlFor="plugin-omnibox">
                  Find a sound
               </label>
               <input
                  id="plugin-omnibox"
                  ref={inputRef}
                  className={styles.searchInput}
                  type="search"
                  value={draft}
                  placeholder="Find a sound"
                  title="Search name, company, notes, EQ, reverb. Press / or ⌘K"
                  onChange={(event) => setDraft(event.target.value)}
                  autoComplete="off"
                  spellCheck="false"
               />
               {draft && (
                  <button
                     type="button"
                     className={styles.clearSearch}
                     onClick={() => {
                        setDraft("");
                        dispatch(audioToolDataActions.setSearchQuery(""));
                     }}
                     aria-label="Clear search"
                  >
                     ×
                  </button>
               )}
            </div>
            <div className={styles.actions}>
               {onToggleScan && (
                  <button
                     type="button"
                     className={`${styles.scanButton} ${
                        scanOpen ? styles.scanButtonOpen : ""
                     }`}
                     aria-pressed={Boolean(scanOpen)}
                     aria-controls="apo-add-plugins-sheet"
                     title={
                        isDesktopApp
                           ? "Scan this Mac"
                           : "Add plugins"
                     }
                     onClick={onToggleScan}
                  >
                     <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        focusable="false"
                     >
                        <rect x="2" y="3.2" width="12" height="8.2" rx="1.4" />
                        <path d="M5.5 13h5" />
                        <path d="M8 11.4V13" />
                     </svg>
                     <span>
                        {scanOpen
                           ? "Close"
                           : isDesktopApp
                             ? "Scan"
                             : "Add"}
                     </span>
                  </button>
               )}
               {showLayoutControls && (
                  <DisplayFormatSelector
                     value={displayFormat}
                     onChange={onDisplayFormatChange}
                  />
               )}
            </div>
         </div>
         <div className={styles.metaRow}>
            <p className={styles.count}>
               <span className={styles.catalogName}>{catalogName}</span>
               {filtersOn
                  ? ` · ${visibleCount} of ${totalCount}`
                  : ` · ${totalCount} plugins`}
            </p>
            <div className={styles.chips}>
               <button
                  type="button"
                  className={`${styles.chip} ${
                     (currentFilters?.favorite || []).length > 0
                        ? styles.chipOn
                        : ""
                  }`}
                  onClick={toggleFavorite}
               >
                  Favorites
               </button>
               <button
                  type="button"
                  className={`${styles.chip} ${
                     (currentFilters?.rating || []).some(
                        (value) => Number(value) >= 4
                     )
                        ? styles.chipOn
                        : ""
                  }`}
                  onClick={toggleRated}
               >
                  4★+
               </button>
               <button
                  type="button"
                  className={`${styles.chip} ${
                     (currentFilters?.status || []).some(
                        (value) => String(value).toLowerCase() === "active"
                     )
                        ? styles.chipOn
                        : ""
                  }`}
                  onClick={toggleActive}
               >
                  Active
               </button>
               {extraChips.map((chip) => (
                  <span key={chip.key} className={styles.extraChip}>
                     {chip.label}
                  </span>
               ))}
               {filtersOn && (
                  <button
                     type="button"
                     className={`${styles.chip} ${styles.chipClear}`}
                     onClick={clearAll}
                  >
                     Reset
                  </button>
               )}
            </div>
         </div>
      </div>
   );
}

export default PluginSearch;
