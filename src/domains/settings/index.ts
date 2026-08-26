/**
 * Public API for the Settings domain.
 *
 * Only the screen crosses the boundary. Section components, the nav list and
 * the preference defaults are internal; shared identity lives in
 * `shared/hooks/use-identity.ts` and storage keys in `infrastructure/persistence`.
 */
export { SettingsScreen } from "./components/SettingsScreen";
