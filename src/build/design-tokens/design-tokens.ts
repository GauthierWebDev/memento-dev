/** A value declined for every theme of the design system, keyed by theme id. */
export type ThemedValue = Readonly<Record<string, string>>;

export interface Theme {
  readonly id: string;
  readonly name: string;
}

export interface ColorToken {
  readonly name: string;
  /** A hexadecimal color or an alias to another color token, written `{name}`. */
  readonly value: ThemedValue;
}

export interface ScalarToken {
  readonly name: string;
  readonly value: string;
}

export interface ThemedToken {
  readonly name: string;
  readonly value: ThemedValue;
}

export interface TextStyle {
  readonly name: string;
  readonly fontSize: string;
  readonly lineHeight: string;
  readonly fontWeight: number;
  readonly letterSpacing?: string;
}

export interface DesignTokens {
  readonly name: string;
  /** Ordered themes: the first one is the default theme. */
  readonly themes: readonly Theme[];
  readonly colors: readonly ColorToken[];
  readonly fontFamilies: Readonly<Record<string, string>>;
  readonly textStyles: readonly TextStyle[];
  readonly spacing: readonly ScalarToken[];
  readonly radius: readonly ScalarToken[];
  readonly shadows: readonly ThemedToken[];
  readonly layout: readonly ScalarToken[];
}
