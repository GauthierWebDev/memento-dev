import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import type { SearchDocument } from "@/modules/search/client";
import { SearchPalette } from "./SearchPalette";

const index: SearchDocument[] = [
  {
    url: "/docs/react/hooks",
    title: "Les hooks de React",
    sections: [{ id: "use-effect", heading: "useEffect", text: "Le cycle de vie d'un composant." }],
  },
  {
    url: "/docs/merise/mcd",
    title: "Le MCD",
    sections: [{ id: "entites", heading: "Les entités", text: "Une entité regroupe des données." }],
  },
];

function renderPalette() {
  const loadIndex = vi.fn(async () => index);
  const navigate = vi.fn();
  render(() => <SearchPalette loadIndex={loadIndex} navigate={navigate} />);
  return { loadIndex, navigate, user: userEvent.setup() };
}

async function openAndType(user: ReturnType<typeof userEvent.setup>, query: string) {
  await user.click(screen.getByRole("button", { name: "Rechercher" }));
  await user.type(screen.getByRole("combobox"), query);
}

describe("SearchPalette", () => {
  test("is opened by a button announcing its keyboard shortcut", () => {
    renderPalette();

    expect(screen.getByRole("button", { name: "Rechercher" })).toHaveAttribute(
      "aria-keyshortcuts",
      "Control+K Meta+K",
    );
  });

  test("opens a dialog with the search field focused", async () => {
    const { user } = renderPalette();

    await user.click(screen.getByRole("button", { name: "Rechercher" }));

    expect(
      screen.getByRole("dialog", { name: "Rechercher dans la documentation" }),
    ).toHaveAttribute("open");
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  test("loads the index on the first opening only", async () => {
    const { user, loadIndex } = renderPalette();
    expect(loadIndex).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Rechercher" }));

    expect(loadIndex).toHaveBeenCalledOnce();
  });

  test("lists the matching sections and announces how many", async () => {
    const { user } = renderPalette();

    await openAndType(user, "cycle");

    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1));
    expect(screen.getByRole("option")).toHaveTextContent("Les hooks de React");
    expect(screen.getByRole("option")).toHaveTextContent("useEffect");
    expect(screen.getByRole("status")).toHaveTextContent("1 résultat");
  });

  test("highlights the searched words", async () => {
    const { user } = renderPalette();

    await openAndType(user, "cycle");

    await waitFor(() =>
      expect(screen.getByRole("option").querySelector("mark")).toHaveTextContent("cycle"),
    );
  });

  test("moves through the results with the arrow keys and opens one with Enter", async () => {
    const { user, navigate } = renderPalette();
    await openAndType(user, "de");
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(2));
    const combobox = screen.getByRole("combobox");

    await user.keyboard("{ArrowDown}{ArrowDown}");

    const [, second] = screen.getAllByRole("option");
    expect(second).toHaveAttribute("aria-selected", "true");
    expect(combobox).toHaveAttribute("aria-activedescendant", second?.id);

    await user.keyboard("{Enter}");
    expect(navigate).toHaveBeenCalledWith("/docs/merise/mcd#entites");
  });

  test("opens a result when it is clicked", async () => {
    const { user, navigate } = renderPalette();
    await openAndType(user, "entite");

    await user.click(await screen.findByRole("option"));

    expect(navigate).toHaveBeenCalledWith("/docs/merise/mcd#entites");
  });

  test("says when nothing matches", async () => {
    const { user } = renderPalette();

    await openAndType(user, "kubernetes");

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Aucun résultat pour « kubernetes »"),
    );
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  test("can be closed with its close button", async () => {
    const { user } = renderPalette();
    await user.click(screen.getByRole("button", { name: "Rechercher" }));

    fireEvent.click(screen.getByRole("button", { name: "Fermer la recherche" }));

    expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");
  });

  test("says when the index cannot be loaded", async () => {
    const user = userEvent.setup();
    render(() => (
      <SearchPalette loadIndex={() => Promise.reject(new Error("offline"))} navigate={vi.fn()} />
    ));

    await user.click(screen.getByRole("button", { name: "Rechercher" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "La recherche est indisponible pour le moment.",
      ),
    );
  });
});
