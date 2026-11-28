import { useLayoutEffect } from "react";

/** Applied to <html> so dialogs and menus rendered in portals pick up the theme too. */
export const useCabTheme = () => {
  useLayoutEffect(() => {
    document.documentElement.classList.add("cab-theme");
    return () => document.documentElement.classList.remove("cab-theme");
  }, []);
};
