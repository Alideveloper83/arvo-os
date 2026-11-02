import { storageKeys } from "./storage-keys";

/**
 * Pre-hydration theme boot script.
 *
 * `__root.tsx` injects this into the document head so the stored theme and
 * reduce-motion preference apply before first paint — a light-mode session must
 * never see a dark flash. Because it runs before any module exists, it reads
 * storage itself rather than going through `readJSON`; keeping the string here
 * means `infrastructure/persistence` stays the only layer of the application
 * that touches `localStorage`, and the keys still come from the registry.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var m=localStorage.getItem(${JSON.stringify(storageKeys.theme)})||'dark';var dark=m==='system'?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches):m!=='light';document.documentElement.classList.toggle("dark",dark);var r=JSON.parse(localStorage.getItem(${JSON.stringify(storageKeys.settings.reduceMotion)})||'false');document.documentElement.classList.toggle("reduce-motion",r===true);}catch(e){}})();`;
