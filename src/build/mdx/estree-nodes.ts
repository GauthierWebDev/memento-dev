import { parse } from "acorn";
import type { MdxJsxAttribute } from "mdast-util-mdx-jsx";
import type { MdxjsEsm } from "mdast-util-mdxjs-esm";

type EstreeProgram = NonNullable<NonNullable<MdxjsEsm["data"]>["estree"]>;

/**
 * Parses JavaScript into the ESTree program MDX expects. acorn emits standard
 * ESTree; only its TypeScript typings differ from estree-jsx, hence the assertion.
 */
function toEstree(code: string): EstreeProgram {
  return parse(code, { ecmaVersion: "latest", sourceType: "module" }) as unknown as EstreeProgram;
}

/** An `import`/`export` statement inserted into an MDX document. */
export function esmNode(code: string): MdxjsEsm {
  return { type: "mdxjsEsm", value: code, data: { estree: toEstree(code) } };
}

/** A JSX attribute whose value is a JavaScript expression: `name={expression}`. */
export function expressionAttribute(name: string, expression: string): MdxJsxAttribute {
  return {
    type: "mdxJsxAttribute",
    name,
    value: {
      type: "mdxJsxAttributeValueExpression",
      value: expression,
      data: { estree: toEstree(expression) },
    },
  };
}
