import { afterEach, describe, expect, test } from "vitest";
import { SIDEBAR_SCROLL_KEY, SIDEBAR_SCROLL_RESTORE_SCRIPT } from "./sidebar-scroll";

function sidebar(): HTMLElement {
  document.body.innerHTML =
    '<nav id="navigation" style="overflow:auto;height:100px"><div style="height:1000px"></div></nav>';
  return document.getElementById("navigation") as HTMLElement;
}

afterEach(() => {
  sessionStorage.clear();
});

describe("SIDEBAR_SCROLL_RESTORE_SCRIPT", () => {
  test("restores the scroll position the sidebar had on the previous page", () => {
    const navigation = sidebar();
    sessionStorage.setItem(SIDEBAR_SCROLL_KEY, "240");

    new Function(SIDEBAR_SCROLL_RESTORE_SCRIPT)();

    expect(navigation.scrollTop).toBe(240);
  });

  test("remembers the scroll position when the page is left", () => {
    const navigation = sidebar();
    new Function(SIDEBAR_SCROLL_RESTORE_SCRIPT)();
    navigation.scrollTop = 120;

    window.dispatchEvent(new Event("pagehide"));

    expect(sessionStorage.getItem(SIDEBAR_SCROLL_KEY)).toBe("120");
  });
});
