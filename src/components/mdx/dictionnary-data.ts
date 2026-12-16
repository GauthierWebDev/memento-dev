// Dictionnaire de données de la série Merise (exemple de la banque).
// La version technique reprend le MPD et le script SQL générés par ModelIt pour PostgreSQL.
type DataTable = {
	tableName: string;
	hiddenInBasic?: boolean;
	documentName: string;
	columns: DataColumn[];
	primaryKeys?: string[];
	foreignKeys?: string[];
};

type DataColumnType =
	| "Alphanumérique"
	| "Alphabétique"
	| "Numérique"
	| "Date"
	| "Logique";

type DataColumn = {
	name: string;
	logical: string;
	dbmsType: string;
	dbmsLength?: number | string;
	length?: string | number;
	type: DataColumnType;
	hiddenInTechnical?: boolean;
	hiddenInBasic?: boolean;
	dbmsConstraints: string[];
	constraints?: string[];
};

export const dictionnary: DataTable[] = [
	{
		tableName: "customer",
		documentName: "Client",
		primaryKeys: ["id_customer"],
		foreignKeys: ["branch_id", "sponsor_id"],
		columns: [
			{ name: "code client", logical: "id_customer", dbmsType: "INTEGER", type: "Numérique", hiddenInBasic: true, dbmsConstraints: ["NOT_NULL", "IDENTITY"] },
			{ name: "Nom", logical: "lastname", dbmsType: "VARCHAR", type: "Alphabétique", length: 50, dbmsLength: 50, dbmsConstraints: ["NOT_NULL"], constraints: ["Obligatoire"] },
			{ name: "Prénom", logical: "firstname", dbmsType: "VARCHAR", type: "Alphabétique", length: 50, dbmsLength: 50, dbmsConstraints: ["NOT_NULL"], constraints: ["Obligatoire"] },
			{ name: "Adresse e-mail", logical: "email", dbmsType: "VARCHAR", type: "Alphanumérique", length: 100, dbmsLength: 100, dbmsConstraints: ["NOT_NULL", "UNIQUE"], constraints: ["Obligatoire", "Unique"] },
			{ name: "Mot de passe", logical: "password", dbmsType: "VARCHAR", type: "Alphanumérique", length: "> 12", dbmsLength: 255, dbmsConstraints: ["NOT_NULL"], constraints: ["Obligatoire"] },
			{ name: "", logical: "branch_id", dbmsType: "INTEGER", type: "Numérique", hiddenInBasic: true, dbmsConstraints: ["NOT_NULL"] },
			{ name: "", logical: "sponsor_id", dbmsType: "INTEGER", type: "Numérique", hiddenInBasic: true, dbmsConstraints: [] },
		],
	},
	{
		tableName: "branch",
		documentName: "Agence",
		primaryKeys: ["id_branch"],
		columns: [
			{ name: "code agence", logical: "id_branch", dbmsType: "INTEGER", type: "Numérique", hiddenInBasic: true, dbmsConstraints: ["NOT_NULL", "IDENTITY"] },
			{ name: "Nom", logical: "name", dbmsType: "VARCHAR", type: "Alphanumérique", length: 50, dbmsLength: 50, dbmsConstraints: ["NOT_NULL"], constraints: ["Obligatoire"] },
			{ name: "Adresse", logical: "address", dbmsType: "VARCHAR", type: "Alphanumérique", length: 150, dbmsLength: 150, dbmsConstraints: ["NOT_NULL"], constraints: ["Obligatoire"] },
		],
	},
	{
		tableName: "account",
		documentName: "",
		hiddenInBasic: true,
		primaryKeys: ["id_account"],
		columns: [
			{ name: "", logical: "id_account", dbmsType: "INTEGER", type: "Numérique", dbmsConstraints: ["NOT_NULL", "IDENTITY"] },
			{ name: "", logical: "number", dbmsType: "CHAR", type: "Alphanumérique", dbmsLength: 11, dbmsConstraints: ["NOT_NULL", "UNIQUE"] },
			{ name: "", logical: "balance", dbmsType: "NUMERIC", type: "Numérique", dbmsLength: "12,2", dbmsConstraints: ["NOT_NULL"] },
			{ name: "", logical: "opening_date", dbmsType: "DATE", type: "Date", dbmsConstraints: ["NOT_NULL"] },
		],
	},
	{
		tableName: "current_account",
		documentName: "Compte courant",
		primaryKeys: ["id_account"],
		foreignKeys: ["id_account"],
		columns: [
			{ name: "", logical: "id_account", dbmsType: "INTEGER", type: "Numérique", hiddenInBasic: true, dbmsConstraints: ["NOT_NULL"] },
			{ name: "Numéro", logical: "number", dbmsType: "CHAR", type: "Alphanumérique", length: 11, hiddenInTechnical: true, dbmsConstraints: [], constraints: ["Obligatoire", "Unique"] },
			{ name: "Solde", logical: "balance", dbmsType: "NUMERIC", type: "Numérique", hiddenInTechnical: true, dbmsConstraints: [], constraints: ["Obligatoire"] },
			{ name: "Date d'ouverture", logical: "opening_date", dbmsType: "DATE", type: "Date", hiddenInTechnical: true, dbmsConstraints: [], constraints: ["Obligatoire"] },
			{ name: "Découvert autorisé", logical: "overdraft_limit", dbmsType: "NUMERIC", type: "Numérique", dbmsLength: "12,2", dbmsConstraints: [] },
		],
	},
	{
		tableName: "savings_account",
		documentName: "Compte épargne",
		primaryKeys: ["id_account"],
		foreignKeys: ["id_account"],
		columns: [
			{ name: "", logical: "id_account", dbmsType: "INTEGER", type: "Numérique", hiddenInBasic: true, dbmsConstraints: ["NOT_NULL"] },
			{ name: "Numéro", logical: "number", dbmsType: "CHAR", type: "Alphanumérique", length: 11, hiddenInTechnical: true, dbmsConstraints: [], constraints: ["Obligatoire", "Unique"] },
			{ name: "Solde", logical: "balance", dbmsType: "NUMERIC", type: "Numérique", hiddenInTechnical: true, dbmsConstraints: [], constraints: ["Obligatoire"] },
			{ name: "Date d'ouverture", logical: "opening_date", dbmsType: "DATE", type: "Date", hiddenInTechnical: true, dbmsConstraints: [], constraints: ["Obligatoire"] },
			{ name: "Taux d'intérêt", logical: "interest_rate", dbmsType: "NUMERIC", type: "Numérique", dbmsLength: "5,2", dbmsConstraints: ["NOT_NULL"], constraints: ["Obligatoire"] },
		],
	},
	{
		tableName: "customer_holds_account",
		documentName: "",
		hiddenInBasic: true,
		primaryKeys: ["customer_id", "account_id"],
		foreignKeys: ["customer_id", "account_id"],
		columns: [
			{ name: "", logical: "customer_id", dbmsType: "INTEGER", type: "Numérique", dbmsConstraints: ["NOT_NULL"] },
			{ name: "", logical: "account_id", dbmsType: "INTEGER", type: "Numérique", dbmsConstraints: ["NOT_NULL"] },
		],
	},
];
