import { expect, test } from "@playwright/test";

test("reads a real Turkish image, edits, copies, downloads and clears the session", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1150;
    canvas.height = 180;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 1150, 180);
    ctx.font = "bold 60px sans-serif";
    ctx.fillStyle = "#111";
    ctx.fillText("Türkçe metin: çiçek, ışık, üzüm.", 35, 110);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  const file = {
    name: "sayfa.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  };
  await page
    .getByTestId("files")
    .setInputFiles([file, { ...file, name: "ikinci.png" }]);
  await page
    .getByRole("button", { name: "Metne dönüştür", exact: true })
    .click();
  const output = page.getByRole("textbox", { name: "Çıkarılan metin" });
  await expect(output).toHaveValue(/çiçek.*ışık.*üzüm/i, { timeout: 75_000 });
  await expect(output).toBeEditable({ timeout: 75_000 });
  await output.fill("Düzenlenmiş metin.");
  await page.getByRole("button", { name: "Kopyala", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "Düzenlenmiş metin.",
  );
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Word indir", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("sayfa.docx");
  await page.getByRole("button", { name: "Temizle", exact: true }).click();
  await page
    .getByRole("button", { name: "Oturumu temizle", exact: true })
    .click();
  await expect(output).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "Görsel seç", exact: true }),
  ).toBeVisible();
});

test("shows the brand, explains invalid uploads and fits a phone screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page).toHaveTitle("Scanly");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Scanly");
  await expect(page.locator("body")).not.toContainText(
    /optika|img2txt|görselden metin/i,
  );
  await page
    .getByTestId("files")
    .setInputFiles({
      name: "invalid.png",
      mimeType: "image/png",
      buffer: Buffer.from("invalid"),
    });
  await expect(
    page.getByRole("alert").filter({ hasText: "invalid.png" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("switches language and theme and remembers both", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", "tr");
  await expect(html).toHaveAttribute("data-theme", "dark");
  const header = page.getByRole("banner");
  const buttons = header.getByRole("button");
  await expect(buttons.nth(-1)).toHaveText("Temizle");
  await expect(buttons.nth(-2)).toHaveAccessibleName("Switch to English");

  await buttons.nth(-2).click();
  await expect(html).toHaveAttribute("lang", "en");
  await expect(header.getByRole("button", { name: "Clear" })).toBeVisible();
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(html).toHaveAttribute("data-theme", "light");

  await page.reload();
  await expect(html).toHaveAttribute("lang", "en");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("button", { name: "Choose image" })).toBeVisible();
  await page
    .getByTestId("files")
    .setInputFiles({
      name: "invalid.png",
      mimeType: "image/png",
      buffer: Buffer.from("invalid"),
    });
  await expect(
    page.getByRole("alert").filter({ hasText: "invalid.png" }),
  ).toContainText(
    "invalid.png: Choose a valid JPG, JPEG, PNG or WEBP image.",
  );

  await page.getByRole("button", { name: "Türkçe'ye geç" }).click();
  await page.getByRole("button", { name: "Koyu temaya geç" }).click();
  await expect(html).toHaveAttribute("lang", "tr");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("alert").filter({ hasText: "invalid.png" }),
  ).toContainText(
    "invalid.png: Geçerli bir JPG, JPEG, PNG veya WEBP görseli seçin.",
  );
});

test("keeps edited text when replacing it is cancelled", async ({ page }) => {
  await page.goto("/");
  const output = page.getByRole("textbox", { name: "Çıkarılan metin" });
  await expect(output).not.toBeEditable();
  const file = await page.evaluate(
    () => document.createElement("canvas").toDataURL().split(",")[1],
  );
  await page
    .getByTestId("files")
    .setInputFiles({
      name: "blank.png",
      mimeType: "image/png",
      buffer: Buffer.from(file, "base64"),
    });
  await output.fill("Korumak istediğim metin");
  await page
    .getByRole("button", { name: "Metne dönüştür", exact: true })
    .click();
  await page.getByRole("button", { name: "Vazgeç" }).click();
  await expect(output).toHaveValue("Korumak istediğim metin");
});
