import { useState, useEffect } from "react";

export function useScreenNav(initialScreen, budgetReduced) {
  const [activeScreen, setActiveScreen] = useState(initialScreen);

  useEffect(() => {
    if (budgetReduced) {
      setActiveScreen("progress");
    }
  }, [budgetReduced]);

  return { activeScreen, setActiveScreen };
}
