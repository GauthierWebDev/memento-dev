export interface ReadingGeometry {
	/** Position du haut de l'article par rapport au haut de l'écran (négative une fois dépassé). */
	contentTop: number;
	contentHeight: number;
	viewportHeight: number;
}

/** Part de l'article déjà lue, entre 0 et 1 : elle atteint 1 quand le bas de l'article arrive en bas de l'écran. */
export function readingProgress({ contentTop, contentHeight, viewportHeight }: ReadingGeometry): number {
	const scrollableHeight = contentHeight - viewportHeight;
	if (scrollableHeight <= 0) return 1;
	return Math.min(1, Math.max(0, -contentTop / scrollableHeight));
}
