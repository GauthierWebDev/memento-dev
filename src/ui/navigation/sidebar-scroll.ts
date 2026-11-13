export const SIDEBAR_SCROLL_KEY = "memento-dev:sidebar-scroll";

/**
 * Inline script placed right after the sidebar: restores, before the first
 * paint, the scroll position the sidebar had on the previous page, and saves it
 * when the page is left. Pages are full documents, so it would reset otherwise.
 */
export const SIDEBAR_SCROLL_RESTORE_SCRIPT = `(function(){var key=${JSON.stringify(SIDEBAR_SCROLL_KEY)};var navigation=document.getElementById("navigation");if(!navigation)return;try{var top=sessionStorage.getItem(key);if(top)navigation.scrollTop=Number(top)}catch(error){}addEventListener("pagehide",function(){try{sessionStorage.setItem(key,String(navigation.scrollTop))}catch(error){}})})();`;
