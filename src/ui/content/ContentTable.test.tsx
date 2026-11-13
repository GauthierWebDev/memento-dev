import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { ContentTable } from "./ContentTable";

function renderTable(label?: string) {
  return render(() => (
    <ContentTable label={label}>
      <tbody>
        <tr>
          <td>Cellule</td>
        </tr>
      </tbody>
    </ContentTable>
  ));
}

describe("ContentTable", () => {
  test("wraps the table in a keyboard-scrollable group", () => {
    renderTable();

    const group = screen.getByRole("group", { name: "Tableau" });
    expect(group).toHaveAttribute("tabindex", "0");
    expect(group.querySelector("table")).toHaveTextContent("Cellule");
  });

  test("is not a landmark, so that several tables can share a page", () => {
    renderTable();

    expect(screen.queryByRole("region")).toBeNull();
  });

  test("can be named after the table caption", () => {
    renderTable("Document Musicien");

    expect(screen.getByRole("group", { name: "Document Musicien" })).toBeInTheDocument();
  });
});
