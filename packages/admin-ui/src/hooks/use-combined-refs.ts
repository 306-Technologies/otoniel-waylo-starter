import { useCallback, type MutableRefObject, type Ref } from "react";

export function useCombinedRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return useCallback(
    (node: T | null) => {
      for (const ref of refs) {
        if (!ref) {
          continue;
        }

        if (typeof ref === "function") {
          ref(node);
          continue;
        }

        (ref as MutableRefObject<T | null>).current = node;
      }
    },
    refs as Array<Ref<T> | undefined>,
  );
}
