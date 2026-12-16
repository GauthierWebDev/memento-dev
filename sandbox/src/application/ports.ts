import type { Dialect } from "../domain/dialect.ts";

/** Ce qu'une requête a produit, les lignes étant déjà déposées dans le collecteur. */
export type ExecutedStatement =
	| { kind: "rows"; columns: string[] }
	| { kind: "done"; command: string; affectedRows: number | null };

/** Reçoit les lignes brutes du moteur ; false signifie qu'il faut arrêter la lecture. */
export type RowSink = { accept(row: unknown[]): boolean };

/** Connexion à un bac à sable, avec les droits restreints de sa session. */
export type SandboxConnection = {
	/** Exécute une requête ; s'arrête de lire dès que le collecteur refuse une ligne. */
	execute(statement: string, rows: RowSink): Promise<ExecutedStatement>;
	/** Interrompt la requête en cours depuis une connexion d'administration (le visiteur ne peut pas l'empêcher). */
	cancel(): Promise<void>;
	/** Coupe la connexion sans attendre, quand l'annulation n'a pas suffi. */
	destroy(): void;
	close(): Promise<void>;
};

/** Un moteur SQL (PostgreSQL, MariaDB) qui crée des bacs à sable isolés, un par session et par dialecte. */
export type SqlEngine<Handle> = {
	readonly dialect: Dialect;
	/** Au démarrage : supprime les restes d'une exécution précédente et prépare la base modèle. */
	prepare(): Promise<void>;
	/** Faux si le serveur a redémarré depuis la préparation : ses données en mémoire, bacs à sable compris, sont perdues. */
	isPrepared(): Promise<boolean>;
	createSandbox(): Promise<Handle>;
	connect(handle: Handle): Promise<SandboxConnection>;
	dropSandbox(handle: Handle): Promise<void>;
	close(): Promise<void>;
};
