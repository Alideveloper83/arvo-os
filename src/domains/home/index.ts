/**
 * Public API for the Home domain.
 *
 * Home is a leaf feature: nothing outside it needs its data, hooks or section
 * components, so only the screen is exposed. The cross-project activity feed it
 * renders is owned by `app/read-models/activity.read-model.ts`.
 */
export { HomeScreen } from "./components/HomeScreen";
