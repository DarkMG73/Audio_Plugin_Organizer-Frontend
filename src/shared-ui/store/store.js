import { configureStore } from "@reduxjs/toolkit";
import audioToolDataReducer from "./audioToolDataSlice";
import authReducer from "./authSlice";
import elementDimensionsReducer from "./elementDimensionsSlice";
import loadingRequestsReducer from "./loadingRequestsSlice";
import midiLibraryReducer from "./midiLibrarySlice";
import workspaceReducer from "./workspaceSlice";

export default configureStore({
  reducer: {
    toolsData: audioToolDataReducer,
    auth: authReducer,
    elementDimensions: elementDimensionsReducer,
    loadingRequests: loadingRequestsReducer,
    midiLibrary: midiLibraryReducer,
    workspace: workspaceReducer,
  },
});
