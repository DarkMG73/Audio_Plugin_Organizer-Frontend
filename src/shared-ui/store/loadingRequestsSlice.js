import { createSlice } from "@reduxjs/toolkit";

const initState = {
   pendingLoadRequests: 0
};

function asCount(value) {
   const numeric = Number(value);
   return Number.isFinite(numeric) ? numeric : 0;
}

export const loadingRequestsSlice = createSlice({
   name: "loadingRequests",
   initialState: initState,
   reducers: {
      addToLoadRequest: (state) => {
         state.pendingLoadRequests = asCount(state.pendingLoadRequests) + 1;
      },
      removeFromLoadRequest: (state) => {
         state.pendingLoadRequests = Math.max(
            0,
            asCount(state.pendingLoadRequests) - 1
         );
      }
   }
});

export const loadingRequestsActions = loadingRequestsSlice.actions;

export default loadingRequestsSlice.reducer;
