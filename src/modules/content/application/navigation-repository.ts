import type { Navigation } from "../domain/navigation";

/** Port giving access to the site navigation written by the authors. */
export interface NavigationRepository {
  load(): Promise<Navigation>;
}
