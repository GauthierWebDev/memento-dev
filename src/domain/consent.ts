export type ConsentChoice = "accepted" | "refused";

const CONSENT_COOKIE = "memento-statistiques";
// Durée de conservation du choix recommandée par la CNIL : 6 mois.
const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

export function readConsent(cookies: string): ConsentChoice | undefined {
	const value = cookies
		.split(";")
		.map((cookie) => cookie.trim().split("="))
		.find(([name]) => name === CONSENT_COOKIE)?.[1];
	return value === "accepted" || value === "refused" ? value : undefined;
}

export function consentCookie(choice: ConsentChoice, { secure }: { secure: boolean }): string {
	return [`${CONSENT_COOKIE}=${choice}`, `Max-Age=${CONSENT_MAX_AGE_SECONDS}`, "Path=/", "SameSite=Lax", ...(secure ? ["Secure"] : [])].join("; ");
}
