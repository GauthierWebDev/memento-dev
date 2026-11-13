import type { ColorToken } from "./design-tokens";

const ALIAS = /^\{([A-Za-z0-9][A-Za-z0-9_.-]*)\}$/;

/** Returns the token name referenced by an alias such as `{brand}`, if any. */
export function readColorAlias(value: string): string | undefined {
  return ALIAS.exec(value)?.[1];
}

export type ColorResolver = (tokenName: string, themeId: string) => string;

/** Builds a resolver turning any color token into its literal value for a theme. */
export function createColorResolver(colors: readonly ColorToken[]): ColorResolver {
  const colorsByName = new Map(colors.map((color) => [color.name, color]));

  const resolve = (tokenName: string, themeId: string, visited: readonly string[]): string => {
    if (visited.includes(tokenName)) {
      throw new Error(`Circular color alias: ${[...visited, tokenName].join(" → ")}.`);
    }

    const color = colorsByName.get(tokenName);
    if (!color) throw new Error(`Unknown color token "${tokenName}".`);

    const value = color.value[themeId];
    if (value === undefined) {
      throw new Error(`Color token "${tokenName}" has no value for theme "${themeId}".`);
    }

    const aliasedName = readColorAlias(value);
    return aliasedName ? resolve(aliasedName, themeId, [...visited, tokenName]) : value;
  };

  return (tokenName, themeId) => resolve(tokenName, themeId, []);
}
