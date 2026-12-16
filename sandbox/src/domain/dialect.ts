export const DIALECTS = ["postgresql", "mariadb"] as const;

export type Dialect = (typeof DIALECTS)[number];

export function isDialect(value: unknown): value is Dialect {
	return DIALECTS.includes(value as Dialect);
}
