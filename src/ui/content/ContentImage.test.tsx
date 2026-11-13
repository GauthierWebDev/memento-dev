import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import ContentImage from "./ContentImage";

const image = {
  src: "/assets/mcd-1520.webp",
  w: 1520,
  h: 760,
  srcset: "/assets/mcd-380.webp 380w, /assets/mcd-760.webp 760w, /assets/mcd-1520.webp 1520w",
};

describe("ContentImage", () => {
  test("exposes its text alternative", () => {
    render(() => <ContentImage image={image} alt="Un MCD" />);

    expect(screen.getByRole("img", { name: "Un MCD" })).toBeInTheDocument();
  });

  test("keeps an empty alternative for decorative images (RGAA 1.2)", () => {
    const { container } = render(() => <ContentImage image={image} alt="" />);

    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });

  test("lets the browser pick a variant sized for the content column", () => {
    render(() => <ContentImage image={image} alt="Un MCD" />);
    const element = screen.getByRole("img");

    expect(element).toHaveAttribute("srcset", image.srcset);
    expect(element).toHaveAttribute("sizes", "(min-width: 760px) 760px, 100vw");
    expect(element).toHaveAttribute("src", "/assets/mcd-1520.webp");
  });

  test("reserves its space to avoid layout shifts", () => {
    render(() => <ContentImage image={image} alt="Un MCD" />);

    expect(screen.getByRole("img")).toHaveAttribute("width", "1520");
    expect(screen.getByRole("img")).toHaveAttribute("height", "760");
  });

  test("loads lazily and decodes asynchronously", () => {
    render(() => <ContentImage image={image} alt="Un MCD" />);

    expect(screen.getByRole("img")).toHaveAttribute("loading", "lazy");
    expect(screen.getByRole("img")).toHaveAttribute("decoding", "async");
  });

  test("removes duplicated widths from the srcset", () => {
    render(() => (
      <ContentImage
        image={{
          src: "/a.webp",
          w: 600,
          h: 300,
          srcset: "/b.webp 380w, /a.webp 600w, /a.webp 600w",
        }}
        alt="Petit"
      />
    ));

    expect(screen.getByRole("img")).toHaveAttribute("srcset", "/b.webp 380w, /a.webp 600w");
  });
});
