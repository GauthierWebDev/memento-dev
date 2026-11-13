import { render, screen } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { ContentTable } from "./ContentTable";

test("wraps the table in a keyboard-scrollable region", () => {
  render(() => (
    <ContentTable>
      <tbody>
        <tr>
          <td>Cellule</td>
        </tr>
      </tbody>
    </ContentTable>
  ));

  const region = screen.getByRole("region", { name: "Tableau" });
  expect(region).toHaveAttribute("tabindex", "0");
  expect(region.querySelector("table")).toHaveTextContent("Cellule");
});
