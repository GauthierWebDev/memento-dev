import { describe, expect, it } from "vitest";
import { consentCookie, readConsent } from "./consent";

describe("readConsent", () => {
	it("ne connaît aucun choix sans cookie", () => {
		expect(readConsent("")).toBeUndefined();
		expect(readConsent("theme=dark; autre=1")).toBeUndefined();
	});

	it("lit un choix accepté ou refusé parmi d'autres cookies", () => {
		expect(readConsent("a=1; memento-statistiques=accepted; b=2")).toBe("accepted");
		expect(readConsent("memento-statistiques=refused")).toBe("refused");
	});

	it("ignore une valeur inconnue", () => {
		expect(readConsent("memento-statistiques=peut-etre")).toBeUndefined();
	});
});

describe("consentCookie", () => {
	it("conserve le choix six mois sur tout le site", () => {
		expect(consentCookie("accepted", { secure: true })).toBe("memento-statistiques=accepted; Max-Age=15552000; Path=/; SameSite=Lax; Secure");
	});

	it("omet Secure hors HTTPS (développement local)", () => {
		expect(consentCookie("refused", { secure: false })).toBe("memento-statistiques=refused; Max-Age=15552000; Path=/; SameSite=Lax");
	});
});
