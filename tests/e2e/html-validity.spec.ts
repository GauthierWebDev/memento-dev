import { expect, test } from "@playwright/test";
import { HtmlValidate } from "html-validate";
import { auditedRoutes } from "./audited-routes";

const validator = new HtmlValidate({
  extends: ["html-validate:standard", "html-validate:a11y"],
});

/** RGAA 8.2: the source code must be valid. Checked on the server-rendered HTML. */
for (const route of auditedRoutes) {
  test(`server-rendered HTML of ${route} is valid (RGAA 8.2)`, async ({ request }) => {
    const response = await request.get(route);
    const html = await response.text();

    const report = await validator.validateString(html);
    const messages = report.results.flatMap((result) =>
      result.messages.map((message) => `${message.ruleId} (l.${message.line}): ${message.message}`),
    );

    expect(messages).toEqual([]);
  });
}
