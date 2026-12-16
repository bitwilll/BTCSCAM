// Shared by the root layout (server) and the theme switch (client), so it must stay
// free of "use client": a server component cannot read values out of a client module.

export const THEME_KEY = "theme";

/** Runs in <head> before the page paints, so there is no flash of the wrong theme:
 *  the visitor's saved choice wins, otherwise their device setting decides. */
export const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem("${THEME_KEY}");var t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;
