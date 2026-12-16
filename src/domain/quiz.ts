/**
 * Position de la bonne réponse parmi les choix d'un quiz (une seule bonne réponse).
 * Lève une erreur au build si le quiz est mal écrit, en citant la question pour la retrouver.
 */
export function correctChoiceIndex(correctFlags: boolean[], question: string): number {
	if (correctFlags.length < 2) throw new Error(`Le quiz « ${question} » doit proposer au moins deux choix.`);
	const correctCount = correctFlags.filter(Boolean).length;
	if (correctCount !== 1) {
		throw new Error(`Le quiz « ${question} » doit avoir exactement une bonne réponse (attribut correct), il en a ${correctCount}.`);
	}
	return correctFlags.indexOf(true);
}

/** Lettre d'un choix à partir de sa position : 0 → A, 1 → B… */
export function choiceLetter(index: number): string {
	return String.fromCharCode("A".charCodeAt(0) + index);
}
