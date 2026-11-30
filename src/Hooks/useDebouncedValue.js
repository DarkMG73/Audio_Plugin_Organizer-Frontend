import { useEffect, useState } from "react";

export const FILTER_DEBOUNCE_MS = 175;

export default function useDebouncedValue(value, delay) {
   const wait = delay == null ? FILTER_DEBOUNCE_MS : delay;
   const [debounced, setDebounced] = useState(value);

   useEffect(() => {
      const handle = setTimeout(() => {
         setDebounced(value);
      }, wait);
      return () => clearTimeout(handle);
   }, [value, wait]);

   return debounced;
}
