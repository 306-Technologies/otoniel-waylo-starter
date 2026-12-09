import { useMemo } from "react";

export const useDocumentDirection = () => {
  return useMemo(() => {
    if (typeof document === "undefined") {
      return "ltr" as const;
    }

    return (
      (document.documentElement.getAttribute("dir") as "ltr" | "rtl") || "ltr"
    );
  }, []);
};
