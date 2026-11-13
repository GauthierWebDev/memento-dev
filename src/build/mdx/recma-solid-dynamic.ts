import type { ImportDeclaration, Program } from "estree";
import type { JSXAttribute, JSXElement, JSXIdentifier, JSXMemberExpression } from "estree-jsx";
import { visit } from "estree-util-visit";

const COMPONENTS_OBJECT = "_components";
const DYNAMIC_LOCAL_NAME = "_Dynamic";

function isOverridableElement(
  name: JSXElement["openingElement"]["name"],
): name is JSXMemberExpression & { object: JSXIdentifier } {
  return (
    name.type === "JSXMemberExpression" &&
    name.object.type === "JSXIdentifier" &&
    name.object.name === COMPONENTS_OBJECT
  );
}

// Rollup augments the estree typings with source positions that generated nodes
// do not have, hence the type assertions on the nodes built below.

function jsxIdentifier(name: string): JSXIdentifier {
  return { type: "JSXIdentifier", name } as JSXIdentifier;
}

function componentAttribute(name: JSXMemberExpression & { object: JSXIdentifier }): JSXAttribute {
  return {
    type: "JSXAttribute",
    name: jsxIdentifier("component"),
    value: {
      type: "JSXExpressionContainer",
      expression: {
        type: "MemberExpression",
        object: { type: "Identifier", name: COMPONENTS_OBJECT },
        property: { type: "Identifier", name: name.property.name },
        computed: false,
        optional: false,
      },
    },
  } as unknown as JSXAttribute;
}

function dynamicImport(): ImportDeclaration {
  return {
    type: "ImportDeclaration",
    attributes: [],
    specifiers: [
      {
        type: "ImportSpecifier",
        imported: { type: "Identifier", name: "Dynamic" },
        local: { type: "Identifier", name: DYNAMIC_LOCAL_NAME },
      },
    ],
    source: { type: "Literal", value: "solid-js/web" },
  } as unknown as ImportDeclaration;
}

/**
 * MDX renders Markdown elements as `<_components.p>`, where `_components.p` is
 * either the "p" tag name or an overriding component. Solid compiles member
 * expressions as components only, so they are routed through `<Dynamic>`.
 */
export function recmaSolidDynamic() {
  return (tree: Program): void => {
    let usesDynamic = false;

    visit(tree, (node) => {
      if (node.type !== "JSXElement") return;

      const element = node as JSXElement;
      const name = element.openingElement.name;
      if (!isOverridableElement(name)) return;

      usesDynamic = true;
      element.openingElement.attributes.unshift(componentAttribute(name));
      element.openingElement.name = jsxIdentifier(DYNAMIC_LOCAL_NAME);
      if (element.closingElement) {
        element.closingElement.name = jsxIdentifier(DYNAMIC_LOCAL_NAME);
      }
    });

    if (!usesDynamic) return;

    tree.body.unshift(dynamicImport());
  };
}
