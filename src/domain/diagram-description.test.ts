import { describe, expect, it } from "vitest";
import { describeFlowchart } from "./diagram-description";

describe("describeFlowchart", () => {
	it("liste les nœuds dans l'ordre : titre puis éléments, mise en forme conservée", () => {
		const source = `flowchart LR
  accTitle: Exemple
  event["<div class='table'><b>event</b><hr><b><u>id_event</u></b><br>datetime</div>"]
  client[Client]`;
		expect(describeFlowchart(source).nodes).toEqual([
			{ id: "event", title: "<b>event</b>", items: ["<b><u>id_event</u></b>", "datetime"] },
			{ id: "client", title: "Client", items: [] },
		]);
	});

	it("liste les relations, avec leur libellé et leurs boucles, en nommant les nœuds par leur titre sans balises", () => {
		const source = `flowchart TB
  a["<div class='table'><b>table_3</b><hr>x</div>"]
  b[Contrôleur]
  a --> a
  b -->|2| a`;
		expect(describeFlowchart(source).edges).toEqual([
			{ from: "table_3", to: "table_3", label: undefined },
			{ from: "Contrôleur", to: "table_3", label: "2" },
		]);
	});

	it("présente un sous-graphe comme un groupe de ses nœuds", () => {
		const source = `flowchart TB
  subgraph serveur [Serveur]
    controleur[Contrôleur]
    vues[Vues]
  end`;
		expect(describeFlowchart(source).nodes).toEqual([
			{ id: "serveur", title: "Serveur", items: ["Contrôleur", "Vues"] },
			{ id: "controleur", title: "Contrôleur", items: [] },
			{ id: "vues", title: "Vues", items: [] },
		]);
	});

	it("refuse une ligne qu'il ne sait pas décrire plutôt que de l'omettre", () => {
		expect(() => describeFlowchart("flowchart LR\n  a -.-> b")).toThrow(/a -.-> b/);
	});
});
