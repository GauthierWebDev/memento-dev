/** Maximum width of the content column: the `layout-content` design token. */
export const CONTENT_MAX_WIDTH = 760;

/** Widths generated for content images: half, full and double (high density) column. */
export const CONTENT_IMAGE_WIDTHS = [
  CONTENT_MAX_WIDTH / 2,
  CONTENT_MAX_WIDTH,
  CONTENT_MAX_WIDTH * 2,
];

/** The content column spans the viewport until it reaches its maximum width. */
export const CONTENT_IMAGE_SIZES = `(min-width: ${CONTENT_MAX_WIDTH}px) ${CONTENT_MAX_WIDTH}px, 100vw`;
