import { createSlice } from '@reduxjs/toolkit';

function InitState() {
  const initialState = {};
  initialState.allTools = null;
  initialState.filteredToolsIds = null;
  initialState.toolsMetadata = null;
  initialState.toolsHistory = null;
  initialState.currentFilters = null;
  initialState.toolsSchema = null;
  initialState.goToAddATool = null;
  initialState.addSheetOpen = false;
  initialState.addSheetTab = null;
  initialState.goToToolRows = null;
  initialState.officialImages = null;
  initialState.defaultImages = null;
  initialState.appUserNameMemory = null;
  initialState.searchQuery = '';
  initialState.syncError = null;

  return initialState;
}

export const audioToolDataSlice = createSlice({
  name: 'toolsData',
  initialState: InitState(),
  reducers: {
    /// INITIALIZE STATE /////////////////////////////
    initState: (state, action) => {
      const toolsData = action.payload;
      state.allTools = toolsData.allTools;
      state.filteredToolsIds = [];
      state.toolsMetadata = toolsData.toolsMetadata;
      state.toolsHistory = toolsData.toolsHistory;
      state.currentFilters = toolsData.currentFilters;
      state.toolsSchema = toolsData.toolsSchema;
      state.goToAddATool = 0;
      state.addSheetOpen = false;
      state.addSheetTab = null;
      state.goToToolRows = 0;
      state.officialImages = toolsData.officialImages;
      state.defaultImages = toolsData.defaultImages;
      state.appUserNameMemory = toolsData.appUserNameMemory;
      state.syncError = toolsData.syncError || null;
    },

    /// PARTIAL STATE RESET /////////////////////////////
    partialStateReset: (state, action) => {
      const toolsData = action.payload;
      state.allTools = toolsData.allTools;
      state.filteredToolsIds = toolsData.filteredToolsIds || [];
      state.toolsMetadata = toolsData.toolsMetadata;
      state.toolsHistory = toolsData.toolsHistory;
      state.currentFilters = state.currentFilters || toolsData.currentFilters;
      state.toolsSchema = toolsData.toolsSchema;
      state.goToAddATool = 0;
      state.goToToolRows = 0;
      state.officialImages = toolsData.officialImages;
      state.defaultImages = toolsData.defaultImages;
      state.appUserNameMemory = toolsData.appUserNameMemory;
      state.syncError = toolsData.syncError || state.syncError || null;
    },
    /// ADD TO FILTERS /////////////////////////////
    addToToolFilters: (state, action) => {
      state.currentFilters[action.payload.type] = [
        ...state.currentFilters[action.payload.type],
        action.payload.value,
      ];
    },

    /// REMOVE FROM FILTERS ////////////////////////
    removeFromToolFilters: (state, action) => {
      let newState = [...state.currentFilters[action.payload.type]];

      newState.splice(newState.indexOf(action.payload.value), 1);
      state.currentFilters[action.payload.type] = newState;
    },

    /// SET TOOL FILTERS //////////////////////////
    setToolFilterIds: (state, action) => {
      state.filteredToolsIds = [...action.payload];
    },

    /// CLEAR TOOL FILTER IDS ////////////////////
    clearToolFilterIds: (state, action) => {
      state.filteredToolsIds = [];
    },

    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload || '';
    },

    setFilterValues: (state, action) => {
      if (!state.currentFilters) state.currentFilters = {};
      state.currentFilters[action.payload.type] = [
        ...(action.payload.values || []),
      ];
    },

    clearAllFilters: (state) => {
      state.searchQuery = '';
      state.filteredToolsIds = [];
      if (state.currentFilters) {
        Object.keys(state.currentFilters).forEach((key) => {
          state.currentFilters[key] = [];
        });
      }
    },

    /// GO TO: ADD TOOL /////////////////////////////
    goToAddATool: (state) => {
      const goToAddAToolCount = state.goToAddATool;
      state.goToAddATool = goToAddAToolCount + 1;
      state.addSheetOpen = true;
    },

    openAddSheet: (state, action) => {
      state.addSheetOpen = true;
      const tab = action.payload && action.payload.tab;
      state.addSheetTab = tab || null;
    },

    closeAddSheet: (state) => {
      state.addSheetOpen = false;
    },

    setAddSheetTab: (state, action) => {
      state.addSheetTab = action.payload || null;
    },

    /// GO TO: TOOL ROWS /////////////////////////////
    goToToolRows: (state, action) => {
      const goToToolRowsCount = state.goToToolRows;
      state.goToToolRows = goToToolRowsCount + 1;
    },
  },
});

export const audioToolDataActions = audioToolDataSlice.actions;

export default audioToolDataSlice.reducer;
