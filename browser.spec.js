import { test, expect } from "@playwright/test";
test.use({
  launchOptions: process.env.CI ? {} : { channel: "chrome" },
  baseURL: "http://127.0.0.1:8123",
});
for (const width of [1440, 390]) {
  test("routes " + width, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 900 });
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const route of [
      "",
      "playground",
      "benchmarks",
      "failures",
      "counterfactual",
      "methodology",
      "about",
    ]) {
      await page.goto("/" + route);
      await page.waitForLoadState("networkidle");
      const body = await page.locator("body").innerText();
      console.log(
        width,
        route,
        body.slice(-150),
        await page.evaluate(() => document.documentElement.scrollWidth),
        errors,
      );
      await expect(page.locator("main")).toBeVisible();
      expect(body).not.toContain("Unable to");
      if (route === "failures") await page.locator("details").first().click();
      if (route === "benchmarks")
        await expect(page.locator("table")).toBeVisible();
      if (route === "")
        await expect(page.getByText(/eligible HDFC/)).toBeVisible();
      if (route === "playground") {
        await page.getByRole("button", { name: "Yes", exact: true }).click();
        await expect(page.locator(".smart .amount")).toBeVisible();
      }
      await page.screenshot({
        path: "screenshots/" + (route || "home") + "-" + width + ".png",
        fullPage: route !== "failures",
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    expect(errors).toEqual([]);
  });
}
