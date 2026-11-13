import { CONTENT_IMAGE_SIZES } from "./content-image-sizes";
import { withUniqueDescriptors } from "./srcset";

/** A build-time resized image, as produced by vite-imagetools (`as=img`). */
export interface ResolvedImage {
  readonly src: string;
  readonly w: number;
  readonly h: number;
  readonly srcset?: string;
}

interface ContentImageProps {
  readonly image: ResolvedImage;
  /** Text alternative; an empty string marks a decorative image. */
  readonly alt: string;
}

export default function ContentImage(props: ContentImageProps) {
  return (
    <img
      src={props.image.src}
      srcset={props.image.srcset ? withUniqueDescriptors(props.image.srcset) : undefined}
      sizes={props.image.srcset ? CONTENT_IMAGE_SIZES : undefined}
      width={props.image.w}
      height={props.image.h}
      alt={props.alt}
      loading="lazy"
      decoding="async"
      class="h-auto max-w-full rounded-md"
    />
  );
}
