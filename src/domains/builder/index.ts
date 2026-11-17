/**
 * Public API for the Builder domain.
 *
 * `/builder` and `/builder/$id` both render `BuilderScreen`; the build id is the
 * only thing that crosses the boundary. Builder state, agents, artifacts and
 * their static catalogs are entirely internal — nothing outside this
 * domain reads them.
 */
export { BuilderScreen } from "./components/BuilderScreen";
