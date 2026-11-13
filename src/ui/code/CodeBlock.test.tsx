import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { CodeBlock } from "./CodeBlock";

function renderCodeBlock(attributes: Record<string, string>) {
  return render(() => (
    <CodeBlock class="shiki memento-dev" tabindex="0" {...attributes}>
      <code>const answer = 42;</code>
    </CodeBlock>
  ));
}

describe("CodeBlock", () => {
  test("captions the code with its file name and language", () => {
    renderCodeBlock({ "data-language": "tsx", "data-title": "App.tsx" });
    const figure = screen.getByRole("figure");

    expect(figure.querySelector("figcaption")).toHaveTextContent("App.tsx");
    expect(figure.querySelector("figcaption")).toHaveTextContent("tsx");
    expect(figure.querySelector("pre")).toHaveTextContent("const answer = 42;");
  });

  test("names shell snippets Terminal when they have no file name", () => {
    renderCodeBlock({ "data-language": "bash" });

    expect(screen.getByRole("figure").querySelector("figcaption")).toHaveTextContent("Terminal");
  });

  test("does not label plain text as a language", () => {
    renderCodeBlock({ "data-language": "text" });

    expect(screen.getByRole("figure").querySelector(".md-codeblock__lang")).toBeNull();
  });

  test("keeps the code keyboard-scrollable", () => {
    renderCodeBlock({ "data-language": "tsx" });

    expect(screen.getByRole("figure").querySelector("pre")).toHaveAttribute("tabindex", "0");
  });

  test("offers to copy the code", () => {
    renderCodeBlock({ "data-language": "tsx" });

    expect(screen.getByRole("button", { name: "Copier le code" })).toBeInTheDocument();
  });

  test("numbers its lines when asked", () => {
    renderCodeBlock({ "data-language": "tsx", "data-line-numbers": "" });

    expect(screen.getByRole("figure")).toHaveClass("md-codeblock--numbered");
  });

  test("does not number its lines by default", () => {
    renderCodeBlock({ "data-language": "tsx" });

    expect(screen.getByRole("figure")).not.toHaveClass("md-codeblock--numbered");
  });
});
