import { configureStore } from '@reduxjs/toolkit';
import midiLibraryReducer from './shared-ui/store/midiLibrarySlice';

export default configureStore({
  reducer: {
    midiLibrary: midiLibraryReducer,
  },
});
