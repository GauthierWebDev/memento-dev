export type EngineConfig = { host: string; port: number; adminUser: string; adminPassword: string };

export type Config = {
	port: number;
	trustProxy: boolean;
	frameAncestors: string;
	maxSessions: number;
	idleTtlMs: number;
	postgresql: EngineConfig;
	mariadb: EngineConfig;
};

type Environment = Record<string, string | undefined>;

export function readConfig(environment: Environment): Config {
	const text = (name: string, fallback?: string) => {
		const value = environment[name] ?? fallback;
		if (value === undefined || value === "") throw new Error(`Variable d'environnement manquante : ${name}`);
		return value;
	};
	const integer = (name: string, fallback: number) => {
		const value = environment[name];
		if (value === undefined) return fallback;
		const parsed = Number(value);
		if (!Number.isInteger(parsed) || parsed <= 0) throw new Error(`Nombre entier positif attendu pour ${name} : ${value}`);
		return parsed;
	};

	return {
		port: integer("PORT", 3100),
		trustProxy: environment.TRUST_PROXY === "1",
		frameAncestors: text("FRAME_ANCESTORS", "https://memento-dev.fr"),
		maxSessions: integer("SANDBOX_MAX_SESSIONS", 25),
		idleTtlMs: integer("SANDBOX_IDLE_MINUTES", 20) * 60 * 1000,
		postgresql: {
			host: text("POSTGRES_HOST", "postgresql"),
			port: integer("POSTGRES_PORT", 5432),
			adminUser: text("POSTGRES_ADMIN_USER", "postgres"),
			adminPassword: text("POSTGRES_ADMIN_PASSWORD"),
		},
		mariadb: {
			host: text("MARIADB_HOST", "mariadb"),
			port: integer("MARIADB_PORT", 3306),
			adminUser: text("MARIADB_ADMIN_USER", "root"),
			adminPassword: text("MARIADB_ADMIN_PASSWORD"),
		},
	};
}
