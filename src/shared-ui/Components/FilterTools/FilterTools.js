import { useState, useEffect, Fragment } from "react";
import styles from "./FilterTools.module.css";
import { useSelector, useDispatch } from "react-redux";
import CheckBox from "../../UI/Buttons/CheckBox/CheckBox";
// import SlideButton from '../../UI/Buttons/SlideButton/SlideButton';
import { escapeHtml } from "../../Hooks/utility";
import SetFilteredToolIdList from "../../Hooks/SetFilteredToolList";
import { audioToolDataActions } from "../../store/audioToolDataSlice";
import CollapsibleElm from "../../UI/CollapsibleElm/CollapsibleElm";
import useDebouncedValue, {
   FILTER_DEBOUNCE_MS
} from "../../Hooks/useDebouncedValue";

function FilterTools() {
   const allToolsData = useSelector((state) => state.toolsData);
   const user = useSelector((state) => state.auth.user);
   const dispatch = useDispatch();
   const { currentFilters, allTools, toolsMetadata, searchQuery } =
      allToolsData;
   const debouncedFilters = useDebouncedValue(
      currentFilters,
      FILTER_DEBOUNCE_MS
   );
   const [groomedTopicsObj, setGroomedTopicsObj] = useState(false);
   const doNotFilterList = [
      "name",
      "productURL",
      "photoURL",
      "notes",
      "masterLibraryID",
      "identifier"
   ];
   ////////////////////////////////////////
   /// EFFECTS
   ////////////////////////////////////////
   useEffect(() => {
      dispatch(audioToolDataActions.clearToolFilterIds());
      const filteredToolIdList = SetFilteredToolIdList(
         allTools,
         debouncedFilters,
         searchQuery
      );

      dispatch(audioToolDataActions.setToolFilterIds(filteredToolIdList));
   }, [debouncedFilters, allTools, searchQuery, dispatch]);

   useEffect(() => {
      dispatch(audioToolDataActions.clearToolFilterIds());
   }, [user, dispatch]);

   useEffect(() => {
      if (toolsMetadata) {
         // Groom topic arrays
         const groomedToolsMetadata = { ...toolsMetadata };

         for (const [key, valueArray] of Object.entries(groomedToolsMetadata)) {
            if (!Array.isArray(valueArray)) continue;
            let groomedValue = [];
            valueArray.forEach((name) => {
               if (groomedValue.length > 0) {
                  if (name && name.constructor === String) {
                     let alreadyExists = false;
                     groomedValue.forEach((nameTwo) => {
                        if (
                           nameTwo &&
                           name.replaceAll(" ", "").toLowerCase() ===
                              nameTwo.replaceAll(" ", "").toLowerCase()
                        )
                           alreadyExists = true;
                     });
                     if (!alreadyExists) groomedValue.push(name);
                  } else if (!groomedValue.includes(name)) {
                     groomedValue.push(name);
                  }
               } else {
                  groomedValue.push(name);
               }
            });

            // Alpha Sort Functions
            if (key === "functions") {
               groomedValue = groomedValue.sort((a, b) => a.localeCompare(b));
            }

            groomedToolsMetadata[key] = groomedValue;
         }

         setGroomedTopicsObj(groomedToolsMetadata);
      }
   }, [toolsMetadata]);

   ////////////////////////////////////////
   /// HANDLERS
   ////////////////////////////////////////
   function filterButtonHandler(e) {
      const value = escapeHtml(e.target.value);
      const filterType = e.target.dataset.data;

      if (filterType === "rating") {
         dispatch(
            audioToolDataActions.setFilterValues({
               type: "rating",
               values: value === "" ? [] : [parseInt(value, 10)]
            })
         );
      } else if (filterType === "oversampling" || filterType === "favorite") {
         dispatch(
            audioToolDataActions.setFilterValues({
               type: filterType,
               values: e.target.checked ? [true] : []
            })
         );
      } else if (e.target.checked) {
         dispatch(
            audioToolDataActions.addToToolFilters({
               type: filterType,
               value: value
            })
         );
      } else {
         dispatch(
            audioToolDataActions.removeFromToolFilters({
               type: filterType,
               value: value
            })
         );
      }
   }

   ////////////////////////////////////////
   /// OUTPUT
   ////////////////////////////////////////
   return (
      <div data-testid="filter-tools">
         <h2
            key={"tool-filter-2"}
            className={`section-title ${styles["main-title"]}`}
         >
            Filters
         </h2>
         <p className={styles["filter-hint"]}>
            Combine groups (EQ + analog). Within a group, any match counts.
         </p>
         {currentFilters &&
            Object.values(currentFilters).some(
               (values) => Array.isArray(values) && values.length > 0
            ) && (
               <button
                  type="button"
                  className={styles["clear-filters"]}
                  onClick={() =>
                     dispatch(audioToolDataActions.clearAllFilters())
                  }
               >
                  Clear filters
               </button>
            )}
         {groomedTopicsObj && (
            <div
               key={"tool-filter-1"}
               id="tool-filter"
               className={styles.outerwrap}
            >
               {allTools && !allTools.hasOwnProperty("error") && (
                  <Fragment>
                     <div
                        key={"tool-filter-3"}
                        className={styles["slide-button-wrap"]}
                     >
                        {currentFilters &&
                           Object.keys(currentFilters).map((topic) => {
                              if (doNotFilterList.includes(topic)) return;
                              if (!Array.isArray(groomedTopicsObj[topic]))
                                 return;

                              if (topic === "rating") {
                                 return (
                                    <div
                                       key={topic + "1"}
                                       className={
                                          styles["slide-button-inner-wrap"] +
                                          " " +
                                          styles[
                                             topic + "-slide-button-inner-wrap"
                                          ]
                                       }
                                       data-topic={topic}
                                    >
                                       <h3
                                          key={topic + "2"}
                                          className={
                                             styles[
                                                "slide-button-inner-wrap-title"
                                             ]
                                          }
                                       >
                                          {topic === "rating"
                                             ? "Rated ≥"
                                             : topic}
                                       </h3>
                                       {currentFilters[topic] > 0 && (
                                          <span
                                             key={"tool-filter-1" + topic}
                                             className={
                                                styles["option-selected"]
                                             }
                                          ></span>
                                       )}
                                       <select
                                          key={"tool-filter-2" + topic}
                                          onChange={filterButtonHandler}
                                          data-data={topic}
                                       >
                                          <option
                                             key={topic + "3"}
                                             type="radio"
                                             className={
                                                ["radio-button"] +
                                                " " +
                                                styles[topic + "-radio-button"]
                                             }
                                             value=""
                                          ></option>
                                          {groomedTopicsObj[topic]?.map(
                                             (entry) => {
                                                return (
                                                   <Fragment
                                                      key={entry + "fragment 1"}
                                                   >
                                                      <option
                                                         key={entry + "3"}
                                                         selected={
                                                            Array.isArray(
                                                               currentFilters[
                                                                  topic
                                                               ]
                                                            ) &&
                                                            currentFilters[
                                                               topic
                                                            ].includes(entry)
                                                         }
                                                         type="radio"
                                                         className={
                                                            ["radio-button"] +
                                                            " " +
                                                            styles[
                                                               topic +
                                                                  "-radio-button"
                                                            ]
                                                         }
                                                         value={entry}
                                                      >
                                                         {entry}+
                                                      </option>
                                                   </Fragment>
                                                );
                                             }
                                          )}
                                       </select>
                                    </div>
                                 );
                              }
                              if (
                                 topic === "favorite" ||
                                 topic === "oversampling"
                              ) {
                                 return (
                                    <div
                                       key={topic + "10"}
                                       className={
                                          styles["slide-button-inner-wrap"] +
                                          " " +
                                          styles[
                                             topic + "-slide-button-inner-wrap"
                                          ]
                                       }
                                       data-topic={topic}
                                    >
                                       <h3
                                          key={topic + "20"}
                                          className={
                                             styles[
                                                "slide-button-inner-wrap-title"
                                             ]
                                          }
                                       >
                                          {topic === "oversampling"
                                             ? "O-sample"
                                             : topic}
                                       </h3>
                                       <form key={"tool-filter-form-1" + topic}>
                                          {groomedTopicsObj[topic]?.map(
                                             (entry) => {
                                                return (
                                                   <Fragment
                                                      key={
                                                         "tool-filter-form-2" +
                                                         entry
                                                      }
                                                   >
                                                      <label
                                                         key={
                                                            "tool-filter-form-3" +
                                                            entry
                                                         }
                                                         htmlFor={entry.toString()}
                                                      >
                                                         {entry}
                                                      </label>
                                                      <input
                                                         key={entry + "3"}
                                                         checked={
                                                            currentFilters[
                                                               topic
                                                            ]?.length > 0
                                                         }
                                                         type="checkbox"
                                                         className={
                                                            ["radio-button"] +
                                                            " " +
                                                            styles[
                                                               topic +
                                                                  "-radio-button"
                                                            ]
                                                         }
                                                         data-data={topic}
                                                         onChange={
                                                            filterButtonHandler
                                                         }
                                                         value={entry}
                                                      />
                                                      <span
                                                         key={
                                                            "tool-filter-form-4" +
                                                            entry
                                                         }
                                                         className={
                                                            styles["checkmark"]
                                                         }
                                                      ></span>
                                                   </Fragment>
                                                );
                                             }
                                          )}
                                       </form>
                                    </div>
                                 );
                              }
                              return (
                                 <div
                                    key={topic + "30"}
                                    className={styles["topic-group"]}
                                    data-topic={topic}
                                 >
                                    <CollapsibleElm
                                       key={topic + "20"}
                                       id={topic + "-collapsible-elm"}
                                       styles={{
                                          position: "relative",
                                          display: "flex",
                                          flexWrap: "wrap",
                                          justifyContent: "space-between"
                                       }}
                                       maxHeight="8.5em"
                                       seeMoreButtonText="More"
                                       seeLessButtonText="Less"
                                       open={false}
                                    >
                                       <div
                                          key={topic + "30"}
                                          className={
                                             styles["slide-button-inner-wrap"]
                                          }
                                       >
                                          <h3
                                             key={topic + "40"}
                                             className={
                                                styles[
                                                   "slide-button-inner-wrap-title"
                                                ]
                                             }
                                          >
                                             {topic}
                                          </h3>
                                          {groomedTopicsObj[topic]?.map(
                                             (entry) => {
                                                return (
                                                   <CheckBox
                                                      key={entry + "30"}
                                                      label={entry}
                                                      onClick={
                                                         filterButtonHandler
                                                      }
                                                      checked={
                                                         Array.isArray(
                                                            currentFilters[
                                                               topic
                                                            ]
                                                         ) &&
                                                         currentFilters[
                                                            topic
                                                         ].includes(entry)
                                                      }
                                                      data={topic}
                                                      user={user?.email}
                                                      slideButtonTitleStyles={{
                                                         textAlign: "right",
                                                         fontSize: "10px"
                                                      }}
                                                   />
                                                );
                                             }
                                          )}
                                       </div>
                                    </CollapsibleElm>
                                 </div>
                              );
                           })}
                     </div>
                  </Fragment>
               )}
            </div>
         )}
      </div>
   );
}

export default FilterTools;

//  <SlideButton
//    key={entry + '30'}
//    label={entry}
//    onClick={filterButtonHandler}
//    checked={currentFilters[topic].includes(entry)}
//    data={topic}
//    user={user.email}
//    slideButtonTitleStyles={{
//      textAlign: 'right',
//      fontSize: '10px',
//    }}
//  />

//  <PushButton
//                             key={entry + '30'}
//                             inputOrButton="input"
//                             id={entry + '-button'}
//                             colorType="primary"
//                             value={entry}
//                             label={entry}
//                             data={topic}
//                             size="small"
//                             onClick={filterButtonHandler}
//                             checked={currentFilters[topic].includes(entry)}
//                             styles={{
//                               textAlign: 'right',
//                               fontSize: '10px',
//                             }}
//                           >
//                             Delete this Item
//                           </PushButton>
