import reducer, { loadingRequestsActions } from "./loadingRequestsSlice";

describe("loadingRequestsSlice", () => {
   test("starts at 0 and returns to 0 after add then remove", () => {
      let state = reducer(undefined, { type: "unknown" });
      expect(state.pendingLoadRequests).toBe(0);

      state = reducer(state, loadingRequestsActions.addToLoadRequest());
      expect(state.pendingLoadRequests).toBe(1);

      state = reducer(state, loadingRequestsActions.removeFromLoadRequest());
      expect(state.pendingLoadRequests).toBe(0);
   });

   test("does not drop below 0 after extra removes", () => {
      let state = reducer(undefined, { type: "unknown" });
      state = reducer(state, loadingRequestsActions.removeFromLoadRequest());
      expect(state.pendingLoadRequests).toBe(0);
   });
});
