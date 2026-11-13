import type { NavigationRepository } from "../application/navigation-repository";
import type { Navigation } from "../domain/navigation";

export class InMemoryNavigationRepository implements NavigationRepository {
  constructor(private readonly navigation: Navigation) {}

  async load(): Promise<Navigation> {
    return this.navigation;
  }
}
