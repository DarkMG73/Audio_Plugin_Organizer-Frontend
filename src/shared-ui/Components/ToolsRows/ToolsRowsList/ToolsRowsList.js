import { useState, useRef, useEffect, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import styles from "./ToolsRowsList.module.css";
import ToolsRows from "../ToolsRows/ToolsRows";
import { audioToolDataActions } from "../../../store/audioToolDataSlice";
import BarLoader from "../../../UI/Loaders/BarLoader/BarLoader";
import PluginSearch from "../../PluginSearch/PluginSearch";
import EditToolDialog from "../EditToolDialog/EditToolDialog";
import ToolDetailDialog from "../ToolDetailDialog/ToolDetailDialog";
import { hasActiveFilters } from "../../../Hooks/SetFilteredToolList";
import storage from "../../../storage/storage";
import {
   DEFAULT_LAYOUT,
   normalizeDisplayFormat
} from "../pluginListLayouts";

const DISPLAY_FORMAT_STORAGE_KEY = "appDisplayFormat";

function readSavedDisplayFormat() {
   try {
      const saved = storage("GET", {}, DISPLAY_FORMAT_STORAGE_KEY);
      if (saved && saved.displayFormat) {
         return normalizeDisplayFormat(saved.displayFormat);
      }
   } catch (error) {
      /* keep default */
   }
   return DEFAULT_LAYOUT;
}

function ToolsRowsList(props) {
   const [toolsAreReady, setToolsAreReady] = useState(false);
   const [displayFormat, setDisplayFormatState] = useState(readSavedDisplayFormat);
   const setDisplayFormat = useCallback((format) => {
      const next = normalizeDisplayFormat(format);
      setDisplayFormatState(next);
      storage(
         "ADD",
         { displayFormat: next },
         DISPLAY_FORMAT_STORAGE_KEY,
         false
      );
   }, []);
   const [openAll, setOpenAll] = useState(false);
   const [editingTool, setEditingTool] = useState(null);
   const [viewingTool, setViewingTool] = useState(null);
   const [deletedToolIds, setDeletedToolIds] = useState([]);
   const {
      allTools,
      filteredToolsIds,
      currentFilters,
      goToToolRows,
      searchQuery,
      addSheetOpen
   } = useSelector((state) => state.toolsData);

   const user = useSelector((state) => state.auth.user);
   const toolListRef = useRef();
   const dispatch = useDispatch();

   ////////////////////////////////////////
   /// EFFECTS
   ////////////////////////////////////////
   useEffect(() => {
      if (allTools) {
         setToolsAreReady(true);
      } else {
         setToolsAreReady(false);
      }
   }, [allTools]);

   useEffect(() => {
      if (goToToolRows > 0) {
         const yOffset = -30;

         const y =
            toolListRef.current.getBoundingClientRect().top +
            window.scrollY +
            yOffset;

         window.scrollTo({ top: y, behavior: "smooth" });
      }
   }, [goToToolRows]);

   const handleEditTool = useCallback((tool, toolId) => {
      setViewingTool(null);
      setEditingTool({ tool, toolId });
   }, []);

   const handleViewTool = useCallback((tool, toolId) => {
      setEditingTool(null);
      setViewingTool({ tool, toolId });
   }, []);

   const handleCloseEditor = useCallback(() => {
      setEditingTool(null);
   }, []);

   const handleCloseViewer = useCallback(() => {
      setViewingTool(null);
   }, []);

   const handleDeletedTool = useCallback((toolId) => {
      setDeletedToolIds((ids) =>
         ids.includes(toolId) ? ids : [...ids, toolId]
      );
      setEditingTool(null);
   }, []);
   // useEffect(() => {
   //   props.setScrollToToolsRowsList(sessionResultsBox);
   // }, []);

   ////////////////////////////////////////
   /// FUNCTIONALITY
   ////////////////////////////////////////
   let toolsToDisplay = {};
   if (toolsAreReady) toolsToDisplay = { ...allTools };

   if (toolsAreReady && filteredToolsIds.length > 0) {
      toolsToDisplay = {};
      filteredToolsIds.forEach((id) => {
         toolsToDisplay[id] = allTools[id];
      });
   }

   if (deletedToolIds.length > 0) {
      deletedToolIds.forEach((id) => {
         delete toolsToDisplay[id];
      });
   }

   let noQuestionsMessage = (
      <p>
         You do not have a history yet on this browser. Answer a few items and
         they will be saved to this browser's memory. This history will remain
         available until you decide to erase it.
      </p>
   );

   if (
      toolsAreReady &&
      filteredToolsIds.length <= 0 &&
      hasActiveFilters(currentFilters, searchQuery)
   ) {
      toolsToDisplay = {};
      noQuestionsMessage = (
         <p>
            No plugins match that search and filter combination. Clear a chip,
            drop a category, or try a shorter search like &quot;eq&quot; or
            &quot;valhalla&quot;.
         </p>
      );
   }

   ////////////////////////////////////////
   /// FUNCTIONALITY
   ////////////////////////////////////////
   const handleToggleAddSheet = () => {
      if (addSheetOpen) {
         dispatch(audioToolDataActions.closeAddSheet());
         return;
      }
      dispatch(
         audioToolDataActions.openAddSheet({
            tab: props.isDesktopApp ? "mac" : "catalog"
         })
      );
   };

   ////////////////////////////////////////
   /// OUTPUT
   ////////////////////////////////////////
   return (
      <div
         key="toolsrowsList-1"
         id="tool-row-list"
         className={styles["tool-row-list"]}
      >
         <div className={styles["header-container"]}>
            {/* <h2 key="home" className="section-title">
          Plugins <span className={styles['special-character']}>&</span> Tools
          List
        </h2> */}
         </div>
         <div className={styles["add-a-tool-wrap"]}>
            {!toolsAreReady && <BarLoader />}
            {toolsAreReady && !user && (
               <p className={styles.catalogBanner} role="status">
                  You are browsing the Master catalog. Log in to use My library
                  and copy plugins into it.
               </p>
            )}
         </div>
         {toolsAreReady && (
            <PluginSearch
               displayFormat={displayFormat}
               onDisplayFormatChange={setDisplayFormat}
               openAll={openAll}
               onToggleOpenAll={() => setOpenAll((value) => !value)}
               showLayoutControls={!allTools?.error}
               scanOpen={addSheetOpen}
               onToggleScan={user ? handleToggleAddSheet : null}
               isDesktopApp={props.isDesktopApp}
            />
         )}
         <div
            key={"tool-list-wrap-key"}
            className={styles["tool-list-wrap"]}
            ref={toolListRef}
         >
            {!toolsAreReady && <BarLoader />}
            {toolsAreReady && (
               <ToolsRows
                  key="toolsrowsList-4"
                  allTools={allTools}
                  toolsToDisplay={toolsToDisplay}
                  filteredToolsIds={filteredToolsIds}
                  showLoader={props.showLoader}
                  noQuestionsMessage={noQuestionsMessage}
                  isDesktopApp={props.isDesktopApp}
                  displayFormat={displayFormat}
                  openAll={openAll}
                  onEditTool={handleEditTool}
                  onViewTool={handleViewTool}
                  editingToolId={editingTool?.toolId}
               />
            )}
         </div>
         {viewingTool && (
            <ToolDetailDialog
               key={`view-${viewingTool.toolId}`}
               tool={allTools?.[viewingTool.toolId] || viewingTool.tool}
               toolId={viewingTool.toolId}
               onClose={handleCloseViewer}
               onEdit={handleEditTool}
            />
         )}
         {editingTool && (
            <EditToolDialog
               key={editingTool.toolId}
               tool={allTools?.[editingTool.toolId] || editingTool.tool}
               toolId={editingTool.toolId}
               onClose={handleCloseEditor}
               onDeleted={handleDeletedTool}
            />
         )}
      </div>
   );
}

export default ToolsRowsList;
