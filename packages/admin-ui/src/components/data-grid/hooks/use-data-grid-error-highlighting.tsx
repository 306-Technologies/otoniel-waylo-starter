import { useState } from "react";

export const useDataGridErrorHighlighting = () => {
  const [isHighlighted, setIsHighlighted] = useState(false);

  return {
    isHighlighted,
    setIsHighlighted,
    toggleErrorHighlighting: () => setIsHighlighted((value) => !value),
  };
};
