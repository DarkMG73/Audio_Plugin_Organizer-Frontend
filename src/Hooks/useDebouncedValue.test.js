import { useState } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import useDebouncedValue, { FILTER_DEBOUNCE_MS } from "./useDebouncedValue";

function Probe({ value }) {
   const debounced = useDebouncedValue(value, FILTER_DEBOUNCE_MS);
   return <span data-testid="debounced">{String(debounced)}</span>;
}

function Harness() {
   const [value, setValue] = useState("one");
   return (
      <div>
         <button type="button" onClick={() => setValue("two")}>
            set
         </button>
         <Probe value={value} />
      </div>
   );
}

describe("useDebouncedValue", () => {
   beforeEach(() => {
      jest.useFakeTimers();
   });

   afterEach(() => {
      cleanup();
      jest.useRealTimers();
   });

   test("waits 175ms before publishing a filter click", () => {
      render(<Harness />);
      expect(screen.getByTestId("debounced")).toHaveTextContent("one");
      act(() => {
         screen.getByRole("button", { name: "set" }).click();
      });
      expect(screen.getByTestId("debounced")).toHaveTextContent("one");
      act(() => {
         jest.advanceTimersByTime(FILTER_DEBOUNCE_MS - 1);
      });
      expect(screen.getByTestId("debounced")).toHaveTextContent("one");
      act(() => {
         jest.advanceTimersByTime(1);
      });
      expect(screen.getByTestId("debounced")).toHaveTextContent("two");
   });
});
