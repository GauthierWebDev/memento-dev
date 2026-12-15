import { describe, expect, it } from "vitest";
import { choiceLetter, correctChoiceIndex } from "./quiz";

describe("correctChoiceIndex", () => {
	it("retrouve la position de l'unique bonne réponse", () => {
		expect(correctChoiceIndex([false, true, false], "Question")).toBe(1);
	});

	it("refuse un quiz sans bonne réponse, en nommant la question", () => {
		expect(() => correctChoiceIndex([false, false], "Quand utiliser useReducer ?")).toThrow(/Quand utiliser useReducer \?/);
	});

	it("refuse un quiz avec plusieurs bonnes réponses", () => {
		expect(() => correctChoiceIndex([true, true], "Question")).toThrow(/exactement une/);
	});

	it("refuse un quiz avec moins de deux choix", () => {
		expect(() => correctChoiceIndex([true], "Question")).toThrow(/au moins deux/);
	});
});

describe("choiceLetter", () => {
	it("numérote les choix A, B, C…", () => {
		expect([0, 1, 2, 3].map(choiceLetter)).toEqual(["A", "B", "C", "D"]);
	});
});
