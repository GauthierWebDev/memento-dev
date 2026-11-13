import { expect, type Page, test } from "@playwright/test";

const FIXTURE = "/e2e/composants";
const quizOf = (page: Page) =>
  page.getByRole("note").filter({ hasText: "Quelle est la signature" });

test.describe("quiz", () => {
  test("congratulates the right answer and explains it", async ({ page }) => {
    await page.goto(FIXTURE);
    const quiz = quizOf(page);

    await quiz.getByRole("button", { name: /^A/ }).click();

    await expect(quiz.getByRole("status")).toHaveText("Bonne réponse !");
    await expect(quiz.getByText("On récupère l'état actuel")).toBeVisible();
  });

  test("gives the right answer after a wrong one", async ({ page }) => {
    await page.goto(FIXTURE);
    const quiz = quizOf(page);

    await quiz.getByRole("button", { name: /^B/ }).click();

    await expect(quiz.getByRole("status")).toHaveText(
      "Ce n'est pas la bonne réponse : c'était la réponse A.",
    );
    await expect(quiz.getByRole("button", { name: /^B/ })).toHaveAttribute("aria-pressed", "true");
  });

  test("is operable with the keyboard", async ({ page }) => {
    await page.goto(FIXTURE);
    const quiz = quizOf(page);
    await quiz.getByRole("button", { name: /^A/ }).focus();

    await page.keyboard.press("Enter");

    await expect(quiz.getByRole("status")).toHaveText("Bonne réponse !");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("keeps the answer behind « Voir la réponse »", async ({ page }) => {
      await page.goto(FIXTURE);
      const quiz = quizOf(page);

      await quiz.getByText("Voir la réponse").click();

      await expect(quiz.getByText("Bonne réponse : A")).toBeVisible();
    });
  });
});
