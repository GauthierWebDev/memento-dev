import { expect, test } from "@playwright/test";

const FIXTURE = "/e2e/composants";

test.describe("code tabs", () => {
  test("show one file at a time, named after it", async ({ page }) => {
    await page.goto(FIXTURE);
    const tablist = page.getByRole("tablist", { name: "Fichiers du composant" });

    await expect(tablist.getByRole("tab")).toHaveText(["App.tsx", "TodoList.tsx", "todo-list.css"]);
    await expect(page.getByRole("tabpanel")).toHaveCount(1);
    await expect(page.getByRole("tabpanel")).toContainText("export const App");
  });

  test("are operable with the keyboard", async ({ page }) => {
    await page.goto(FIXTURE);
    const tablist = page.getByRole("tablist", { name: "Fichiers du composant" });
    await tablist.getByRole("tab", { name: "App.tsx" }).focus();

    await page.keyboard.press("ArrowRight");

    await expect(tablist.getByRole("tab", { name: "TodoList.tsx" })).toBeFocused();
    await expect(page.getByRole("tabpanel")).toContainText("export const TodoList");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("show every file one after the other", async ({ page }) => {
      await page.goto(FIXTURE);

      await expect(page.getByRole("tablist")).toHaveCount(0);
      await expect(page.locator(".md-code-tabs figure")).toHaveCount(3);
    });
  });
});

test.describe("callouts", () => {
  test("carry their level as a word", async ({ page }) => {
    await page.goto(FIXTURE);

    await expect(page.getByRole("note").filter({ hasText: "Une note sans titre." })).toContainText(
      "Note",
    );
    await expect(page.getByRole("note").filter({ hasText: "Raccourci" })).toContainText("Astuce");
  });

  test("hide the answer of a question until asked, without JavaScript", async ({ page }) => {
    await page.goto(FIXTURE);
    const question = page.getByRole("note").filter({ hasText: "Pourquoi un hook" });

    await expect(question.getByText("Pour que les outils reconnaissent")).toBeHidden();
    await question.getByText("Voir la réponse").click();
    await expect(question.getByText("Pour que les outils reconnaissent")).toBeVisible();
  });

  test("can fold their body behind « Lire la suite »", async ({ page }) => {
    await page.goto(FIXTURE);
    const callout = page.getByRole("note").filter({ hasText: "Pour aller plus loin" });

    await expect(callout.getByText("Un contenu replié par défaut.")).toBeHidden();
    await callout.getByText("Lire la suite").click();
    await expect(callout.getByText("Un contenu replié par défaut.")).toBeVisible();
  });
});

test("the « À retenir » box is a named region", async ({ page }) => {
  await page.goto(FIXTURE);

  await expect(page.getByRole("region", { name: "À retenir" }).getByRole("listitem")).toHaveCount(
    3,
  );
});
