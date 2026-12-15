// Dictionnaire de données de la série Merise, repris tel quel de main.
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
	dbmsLength?: number;
	length?: string | number;
	type: DataColumnType;
	hiddenInTechnical?: boolean;
	hiddenInBasic?: boolean;
	dbmsConstraints: string[];
	constraints?: string[];
};

export const dictionnary: DataTable[] = [
	{
		tableName: "musician",
		documentName: "Musicien",
		primaryKeys: ["id_musician"],
		columns: [
			{
				name: "code musicien",
				logical: "id_musician",
				dbmsType: "SERIAL",
				type: "Numérique",
				hiddenInBasic: true,
				dbmsConstraints: ["NOT_NULL", "UNIQUE"],
			},
			{
				name: "Nom",
				logical: "lastname",
				dbmsType: "VARCHAR",
				type: "Numérique",
				length: 30,
				dbmsLength: 30,
				dbmsConstraints: ["NOT_NULL"],
				constraints: ["Obligatoire"],
			},
			{
				name: "Prénom",
				logical: "firstname",
				dbmsType: "VARCHAR",
				type: "Numérique",
				length: 30,
				dbmsLength: 30,
				dbmsConstraints: ["NOT_NULL"],
				constraints: ["Obligatoire"],
			},
			{
				name: "Instruments",
				logical: "instruments",
				dbmsType: "VARCHAR[]",
				type: "Alphabétique",
				length: 30,
				dbmsLength: 30,
				dbmsConstraints: ["NOT_NULL"],
				constraints: ["Obligatoire"],
			},
			{
				name: "Adresse e-mail",
				logical: "email",
				dbmsType: "VARCHAR",
				type: "Alphanumérique",
				length: 50,
				dbmsLength: 50,
				dbmsConstraints: ["NOT_NULL", "UNIQUE"],
				constraints: ["Obligatoire", "Unique"],
			},
			{
				name: "Mot de passe",
				logical: "password",
				dbmsType: "VARCHAR",
				type: "Alphanumérique",
				length: "> 12",
				dbmsLength: 32,
				dbmsConstraints: ["NOT_NULL"],
				constraints: ["Obligatoire"],
			},
		],
	},
	{
		tableName: "musician_participates_event",
		documentName: "",
		hiddenInBasic: true,
		primaryKeys: ["id_musician", "event_id"],
		foreignKeys: ["id_musician", "event_id"],
		columns: [
			{
				name: "",
				logical: "event_id",
				dbmsType: "SERIAL",
				type: "Numérique",
				dbmsConstraints: ["NOT_NULL"],
			},
			{
				name: "Lieu",
				logical: "location",
				dbmsType: "VARCHAR",
				type: "Alphabétique",
				dbmsLength: 30,
				dbmsConstraints: ["NOT_NULL"],
			},
			{
				name: "Date et heure",
				logical: "datetime",
				dbmsType: "TIMESTAMP",
				type: "Alphabétique",
				dbmsLength: 30,
				dbmsConstraints: ["NOT_NULL"],
			},
		],
	},
	{
		tableName: "event",
		documentName: "",
		hiddenInBasic: true,
		primaryKeys: ["id_event"],
		columns: [
			{
				name: "",
				logical: "id_event",
				dbmsType: "SERIAL",
				type: "Numérique",
				dbmsConstraints: ["NOT_NULL", "UNIQUE"],
			},
			{
				name: "Lieu",
				logical: "location",
				dbmsType: "VARCHAR",
				type: "Alphabétique",
				dbmsLength: 30,
				dbmsConstraints: ["NOT_NULL"],
			},
			{
				name: "Date et heure",
				logical: "datetime",
				dbmsType: "TIMESTAMP",
				type: "Alphabétique",
				dbmsLength: 30,
				dbmsConstraints: ["NOT_NULL"],
			},
		],
	},
	{
		tableName: "concert",
		documentName: "Concert",
		primaryKeys: ["id_concert"],
		foreignKeys: ["event_id"],
		columns: [
			{
				name: "code concert",
				logical: "id_concert",
				dbmsType: "SERIAL",
				type: "Numérique",
				hiddenInBasic: true,
				dbmsConstraints: ["NOT_NULL", "UNIQUE"],
			},
			{
				name: "Date et heure",
				logical: "datetime",
				dbmsType: "TIMESTAMP",
				type: "Date",
				hiddenInTechnical: true,
				dbmsConstraints: ["NOT_NULL"],
				constraints: ["Obligatoire"],
			},
			{
				name: "Lieu",
				logical: "location",
				dbmsType: "VARCHAR",
				type: "Alphabétique",
				hiddenInTechnical: true,
				dbmsConstraints: ["NOT_NULL"],
				constraints: ["Obligatoire"],
			},
			{
				name: "Tarif",
				logical: "price",
				dbmsType: "MONEY",
				type: "Numérique",
				dbmsConstraints: [],
				constraints: ["Obligatoire"],
			},
			{
				name: "",
				logical: "event_id",
				dbmsType: "SERIAL",
				type: "Numérique",
				hiddenInBasic: true,
				dbmsConstraints: ["NOT_NULL"],
			},
		],
	},
	{
		tableName: "rehearsal",
		documentName: "Répétition",
		primaryKeys: ["id_rehearsal"],
		foreignKeys: ["event_id"],
		columns: [
			{
				name: "code répétition",
				logical: "id_rehearsal",
				dbmsType: "SERIAL",
				type: "Numérique",
				hiddenInBasic: true,
				dbmsConstraints: ["NOT_NULL", "UNIQUE"],
			},
			{
				name: "Date et heure",
				logical: "datetime",
				dbmsType: "TIMESTAMP",
				type: "Date",
				hiddenInTechnical: true,
				dbmsConstraints: ["NOT_NULL"],
				constraints: ["Obligatoire"],
			},
			{
				name: "Lieu",
				logical: "location",
				dbmsType: "VARCHAR",
				type: "Alphabétique",
				hiddenInTechnical: true,
				dbmsConstraints: ["NOT_NULL"],
				constraints: ["Obligatoire"],
			},
			{
				name: "",
				logical: "event_id",
				dbmsType: "SERIAL",
				type: "Numérique",
				hiddenInBasic: true,
				dbmsConstraints: ["NOT_NULL"],
			},
		],
	},
];

