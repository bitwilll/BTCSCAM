// Shared by the root layout (server) and the theme switch (client), so it must stay
// free of "use client": a server component cannot read values out of a client module.

export const THEME_KEY = "theme";

/** Runs in <head> before the page paints, so there is no flash of the wrong theme.
 *  Every visitor starts in the light theme, whatever their device is set to. Dark shows
 *  only for someone who chose it with the switch, which saves "dark" under THEME_KEY. */
export const THEME_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.setAttribute("data-theme","dark")}catch(e){}})()`;
