const WORDS_PER_MINUTE = 200;

export function readingTimeInMinutes(body: string, wordsPerMinute = WORDS_PER_MINUTE): number {
	const prose = body
		.replace(/^(import|export)\s.*$/gm, "")
		.replace(/<\/?[A-Za-z][^>]*>/g, " ");
	const wordCount = prose.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
	return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
}

// Emojis réservés aux articles : retirés des surfaces d'interface (TOC, recherche, meta).
const EMOJI_PATTERN = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{FE0F}\u{200D}\u{20E3}]/gu;

export function stripEmoji(text: string): string {
	return text.replace(EMOJI_PATTERN, "").replace(/\s{2,}/g, " ").trim();
}
