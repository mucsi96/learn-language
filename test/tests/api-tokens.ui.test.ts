import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { edges, expectPageFillsScreen, textLines } from "../app.ts";
import { apiTokens, createApiToken, decryptApiToken } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const description =
  "Generate API tokens for external tools. Dictionary tokens let e-book readers access the translation endpoint. Known cards export tokens allow downloading your known words as JSON from the export endpoint.";
const dictionary = "Dictionary (e-book reader)";
const knownCardsExport = "Known cards export";
const noPurpose = "Choose a purpose";

const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "API Tokens", exact: true });
const nameField = (page: Page) => page.getByRole("textbox", { name: "Token name", exact: true });
const purposeChoice = (page: Page) => page.getByRole("combobox", { name: "Purpose", exact: true });
const generateButton = (page: Page) => page.getByRole("button", { name: "Generate token", exact: true });
const tokenList = (page: Page) => page.getByRole("list", { name: "API tokens", exact: true });
const entries = (page: Page) => tokenList(page).getByRole("listitem");
const deleteButton = (page: Page, name: string) =>
  tokenList(page).getByRole("button", { name: `Delete ${name}`, exact: true });
const confirmation = (page: Page) => page.getByRole("dialog", { name: "Confirmation", exact: true });
const placeholders = (page: Page) => page.getByRole("list", { name: "Loading API tokens", exact: true });
const emptyState = (page: Page) => page.getByText("No API tokens yet", { exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });

async function openApiTokens(page: Page): Promise<void> {
  await page.goto("/settings/api-tokens");
  await expect(heading(page)).toBeVisible();
}

async function choosePurpose(page: Page, purpose: string): Promise<void> {
  await purposeChoice(page).click();
  await page.getByRole("option", { name: purpose, exact: true }).click();
  await expect(purposeChoice(page)).toHaveText(purpose);
}

/** Answers the open confirmation dialog. */
async function answerConfirmation(page: Page, choice: "Yes" | "No"): Promise<void> {
  await confirmation(page).getByRole("button", { name: choice, exact: true }).click();
}

/** Checks that the list holds exactly the tokens `names`, from top to bottom. */
async function expectTokens(page: Page, names: string[]): Promise<void> {
  await expect(entries(page)).toHaveText(names.map((name) => new RegExp(`^${name}(Dictionary|Known cards export)`)));
}

/** Runs `generate` and reads the file the page downloads. */
async function downloadedBy(page: Page, generate: () => Promise<void>): Promise<{ name: string; content: string }> {
  const downloading = page.waitForEvent("download");
  await generate();
  const download = await downloading;
  return { name: download.suggestedFilename(), content: await readFile(await download.path(), "utf8") };
}

/** Generates a token through the form and reads its file. */
async function generateToken(page: Page, name: string, purpose: string): Promise<{ name: string; content: string }> {
  await nameField(page).fill(name);
  await choosePurpose(page, purpose);
  return downloadedBy(page, () => generateButton(page).click());
}

/** The names of the files the page has downloaded, growing with every download. */
function downloadsOf(page: Page): string[] {
  const names: string[] = [];
  page.on("download", (download) => names.push(download.suggestedFilename()));
  return names;
}

/** The requests to generate a token the page has sent, growing with every request. */
function generationsOf(page: Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/api-tokens")) {
      requests.push(request.postData() ?? "");
    }
  });
  return requests;
}

/** Holds back the page's `method` requests for API tokens until the returned function is called. */
async function holdBack(page: Page, method: "GET" | "POST"): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/api-tokens", async (route) => {
    if (route.request().method() === method) await answering;
    await route.fallback();
  });
  return answer;
}

test("opening the API Tokens page by its address shows its title and heading", async ({ page }) => {
  await page.goto("/settings/api-tokens");

  await expect(heading(page)).toBeVisible();
  await expect(page).toHaveTitle("API Tokens | Learn language");

  await page.reload();

  await expect(heading(page)).toBeVisible();
});

test("the page explains what tokens are for", async ({ page }) => {
  await openApiTokens(page);

  const explanation = page.getByText(description, { exact: true });
  await expect(explanation).toBeVisible();
  expect((await edges(explanation)).top).toBeGreaterThanOrEqual((await edges(heading(page))).bottom);
});

test("three placeholder rows stand in while the tokens load", async ({ page }) => {
  await createApiToken({ name: "Kindle", scope: "DICTIONARY" });
  const answer = await holdBack(page, "GET");

  await page.goto("/settings/api-tokens");

  await expect(placeholders(page).getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText("Kindle", { exact: true })).toHaveCount(0);
  await expect(emptyState(page)).toHaveCount(0);

  answer();

  await expect(tokenList(page).getByText("Kindle", { exact: true })).toBeVisible();
  await expect(placeholders(page)).toHaveCount(0);
});

test("shows the empty state without tokens", async ({ page }) => {
  await openApiTokens(page);

  await expect(emptyState(page)).toBeVisible();
  await expect(page.getByText("Generate a token to use with your e-book reader", { exact: true })).toBeVisible();
  await expect(tokenList(page)).toHaveCount(0);
});

test("the form offers a name and two purposes", async ({ page }) => {
  await openApiTokens(page);

  await expect(nameField(page)).toHaveValue("");
  await expect(nameField(page)).toHaveAttribute("placeholder", "e.g. Kindle, Tolino");
  await expect(purposeChoice(page)).toHaveText(noPurpose);
  await expect(generateButton(page)).toHaveText("Generate");

  await purposeChoice(page).click();

  await expect(page.getByRole("option")).toHaveText([dictionary, knownCardsExport]);
  await expect(page.getByRole("option", { selected: true })).toHaveCount(0);
});

test("generates a dictionary token", async ({ page }) => {
  await openApiTokens(page);
  await expect(emptyState(page)).toBeVisible();
  const before = Date.now();

  const file = await generateToken(page, "Test Token", dictionary);

  expect(file.name).toBe("ai-dictionary.token");
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page).getByText("Test Token", { exact: true })).toBeVisible();
  await expect(entries(page)).toContainText(`${dictionary} · `);
  await expect(nameField(page)).toHaveValue("");
  await expect(purposeChoice(page)).toHaveText(noPurpose);
  await expect(generateButton(page)).toBeDisabled();
  const tokens = await apiTokens();
  expect(tokens).toEqual([expect.objectContaining({ name: "Test Token", scope: "DICTIONARY" })]);
  expect(tokens[0].createdAt.getTime()).toBeGreaterThanOrEqual(before);
  expect(tokens[0].createdAt.getTime()).toBeLessThanOrEqual(Date.now());
});

test("Enter generates an export token with the trimmed name", async ({ page }) => {
  await openApiTokens(page);

  await choosePurpose(page, knownCardsExport);
  await nameField(page).fill("  Backup script  ");
  const file = await downloadedBy(page, () => nameField(page).press("Enter"));

  expect(file.name).toBe("known-cards-export.token");
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page).getByText("Backup script", { exact: true })).toBeVisible();
  await expect(entries(page)).toContainText(`${knownCardsExport} · `);
  expect(await apiTokens()).toEqual([
    expect.objectContaining({ name: "Backup script", scope: "KNOWN_CARDS_EXPORT" }),
  ]);
});

test("two tokens can have the same name", async ({ page }) => {
  await openApiTokens(page);
  const first = await generateToken(page, "Kindle", dictionary);
  await expect(entries(page)).toHaveCount(1);
  await expect(nameField(page)).toHaveValue("");

  const second = await generateToken(page, "Kindle", dictionary);

  await expect(tokenList(page).getByText("Kindle", { exact: true })).toHaveCount(2);
  expect(second.content).not.toBe(first.content);
  expect(await apiTokens()).toEqual([
    expect.objectContaining({ name: "Kindle", scope: "DICTIONARY" }),
    expect.objectContaining({ name: "Kindle", scope: "DICTIONARY" }),
  ]);
});

test("Generate token is enabled only with a purpose", async ({ page }) => {
  await openApiTokens(page);

  await nameField(page).fill("Needs Purpose");
  await expect(generateButton(page)).toBeDisabled();

  await choosePurpose(page, dictionary);
  await expect(generateButton(page)).toBeEnabled();
});

test("Generate token is enabled only with a name", async ({ page }) => {
  await openApiTokens(page);

  await choosePurpose(page, knownCardsExport);
  await expect(generateButton(page)).toBeDisabled();

  await nameField(page).fill("   ");
  await expect(generateButton(page)).toBeDisabled();

  await nameField(page).fill("Backup script");
  await expect(generateButton(page)).toBeEnabled();
});

test("Enter without a purpose generates nothing", async ({ page }) => {
  const downloads = downloadsOf(page);
  const generations = generationsOf(page);
  await openApiTokens(page);
  await expect(emptyState(page)).toBeVisible();

  await nameField(page).fill("Kindle");
  await nameField(page).press("Enter");

  await expect(emptyState(page)).toBeVisible();
  await expect(nameField(page)).toHaveValue("Kindle");
  await expect(page.getByText("An error occurred.")).toHaveCount(0);
  expect(generations).toEqual([]);
  expect(downloads).toEqual([]);
  expect(await apiTokens()).toEqual([]);
});

test("Enter generates no second token while one is being generated", async ({ page }) => {
  const downloads = downloadsOf(page);
  const generations = generationsOf(page);
  const answer = await holdBack(page, "POST");
  await openApiTokens(page);
  await nameField(page).fill("Kindle");
  await choosePurpose(page, dictionary);

  await generateButton(page).click();
  await expect(generateButton(page)).toBeDisabled();
  await nameField(page).press("Enter");
  await expect(generateButton(page)).toBeDisabled();

  answer();

  await expect(entries(page)).toHaveCount(1);
  await expect(nameField(page)).toHaveValue("");
  await expect.poll(() => downloads).toEqual(["ai-dictionary.token"]);
  expect(generations).toHaveLength(1);
  expect(await apiTokens()).toHaveLength(1);
});

test("the downloaded file holds only the token", async ({ page }) => {
  await openApiTokens(page);

  const file = await generateToken(page, "Kindle", dictionary);

  expect(file.name).toBe("ai-dictionary.token");
  expect(file.content).toHaveLength(64);
  expect(file.content).toMatch(/^[A-Za-z0-9_-]+$/);
});

test("a generated token cannot be seen again", async ({ page }) => {
  await openApiTokens(page);
  const { content: token } = await generateToken(page, "Kindle", dictionary);
  await expect(entries(page).getByText("Kindle", { exact: true })).toBeVisible();
  expect(await page.content()).not.toContain(token);

  const listing = page.waitForResponse(
    (response) => response.url().endsWith("/api/api-tokens") && response.request().method() === "GET",
  );
  await page.reload();

  expect(await (await listing).text()).not.toContain(token);
  await expect(entries(page).getByText("Kindle", { exact: true })).toBeVisible();
  await expect(entries(page).getByRole("button")).toHaveCount(1);
  await expect(entries(page).getByRole("button")).toHaveAccessibleName("Delete Kindle");
  await expect(entries(page).getByRole("link")).toHaveCount(0);
  expect(await page.content()).not.toContain(token);
  const [stored] = await apiTokens();
  expect(JSON.stringify(stored)).not.toContain(token);
  expect(stored.encryptedToken).not.toContain(Buffer.from(token).toString("base64").replace(/=+$/, ""));
  expect(decryptApiToken(stored.encryptedToken)).toBe(token);
});

test("a failed generation keeps the entries for another try", async ({ page }) => {
  const downloads = downloadsOf(page);
  await openApiTokens(page);
  await expect(emptyState(page)).toBeVisible();
  await page.route(
    "**/api/api-tokens",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );
  await nameField(page).fill("Kindle");
  await choosePurpose(page, dictionary);

  await generateButton(page).click();

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(nameField(page)).toHaveValue("Kindle");
  await expect(purposeChoice(page)).toHaveText(dictionary);
  await expect(generateButton(page)).toBeEnabled();
  expect(downloads).toEqual([]);

  const file = await downloadedBy(page, () => generateButton(page).click());

  expect(file.name).toBe("ai-dictionary.token");
  await expect(entries(page)).toHaveCount(1);
  await expect(entries(page).getByText("Kindle", { exact: true })).toBeVisible();
});

test.describe("in Budapest", () => {
  test.use({ timezoneId: "Europe/Budapest" });

  test("lists the tokens with their purpose and creation time", async ({ page }) => {
    await createApiToken({ name: "Tolino", scope: "DICTIONARY", createdAt: new Date("2026-03-05T13:30:00Z") });
    await createApiToken({
      name: "Backup script",
      scope: "KNOWN_CARDS_EXPORT",
      createdAt: new Date("2026-03-06T23:15:30Z"),
    });

    await openApiTokens(page);

    await expect(entries(page)).toHaveCount(2);
    expect(await textLines(tokenList(page))).toEqual([
      "Tolino",
      "Dictionary (e-book reader) · Mar 5, 2026, 2:30:00 PM",
      "Backup script",
      "Known cards export · Mar 7, 2026, 12:15:30 AM",
    ]);
    for (const [i, name] of ["Tolino", "Backup script"].entries()) {
      const entry = entries(page).nth(i);
      const button = entry.getByRole("button", { name: `Delete ${name}`, exact: true });
      await expect(button).toBeVisible();
      const nameEdges = await edges(entry.getByText(name, { exact: true }));
      expect((await edges(button)).left).toBeGreaterThanOrEqual(nameEdges.right);
    }
    await expect(emptyState(page)).toHaveCount(0);
  });
});

test("a long list scrolls inside its own part", async ({ page }) => {
  for (let reader = 1; reader <= 30; reader++) {
    await createApiToken({ name: `Reader ${String(reader).padStart(2, "0")}`, scope: "DICTIONARY" });
  }
  await page.setViewportSize({ width: 1400, height: 900 });

  await openApiTokens(page);

  const firstToken = tokenList(page).getByText("Reader 01", { exact: true });
  const lastToken = tokenList(page).getByText("Reader 30", { exact: true });
  await expect(firstToken).toBeInViewport({ ratio: 1 });
  await expect(lastToken).not.toBeInViewport();

  await tokenList(page).hover();
  await page.mouse.wheel(0, 10_000);

  await expect(lastToken).toBeInViewport({ ratio: 1 });
  await expectPageFillsScreen(page);
});

test("deletes the only token after confirmation", async ({ page }) => {
  await createApiToken({ name: "Token To Delete", scope: "DICTIONARY" });
  await openApiTokens(page);

  await deleteButton(page, "Token To Delete").click();

  await expect(confirmation(page)).toBeVisible();
  await expect(confirmation(page).getByText('Delete API token "Token To Delete"?', { exact: true })).toBeVisible();

  await answerConfirmation(page, "Yes");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(emptyState(page)).toBeVisible();
  await expect(tokenList(page)).toHaveCount(0);
  expect(await apiTokens()).toEqual([]);
});

test("deletes only the chosen token", async ({ page }) => {
  await createApiToken({ name: "Kindle", scope: "DICTIONARY" });
  await createApiToken({ name: "Backup script", scope: "KNOWN_CARDS_EXPORT" });
  await openApiTokens(page);

  await deleteButton(page, "Kindle").click();
  await answerConfirmation(page, "Yes");

  await expectTokens(page, ["Backup script"]);
  expect(await apiTokens()).toEqual([expect.objectContaining({ name: "Backup script" })]);
});

test("answering No or pressing Escape keeps the token", async ({ page }) => {
  await createApiToken({ name: "Kindle", scope: "DICTIONARY" });
  await openApiTokens(page);

  await deleteButton(page, "Kindle").click();
  await answerConfirmation(page, "No");

  await expect(confirmation(page)).toHaveCount(0);
  await expectTokens(page, ["Kindle"]);

  await deleteButton(page, "Kindle").click();
  await expect(confirmation(page)).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(confirmation(page)).toHaveCount(0);
  await expectTokens(page, ["Kindle"]);
  expect(await apiTokens()).toEqual([expect.objectContaining({ name: "Kindle" })]);
});

test("deleting a token that another tab already deleted shows no error", async ({ context, page: firstTab }) => {
  await createApiToken({ name: "Kindle", scope: "DICTIONARY" });
  await createApiToken({ name: "Tolino", scope: "DICTIONARY" });
  const secondTab = await context.newPage();
  for (const tab of [firstTab, secondTab]) {
    await openApiTokens(tab);
    await expectTokens(tab, ["Kindle", "Tolino"]);
  }
  await deleteButton(firstTab, "Kindle").click();
  await answerConfirmation(firstTab, "Yes");
  await expectTokens(firstTab, ["Tolino"]);
  await expectTokens(secondTab, ["Kindle", "Tolino"]);

  await deleteButton(secondTab, "Kindle").click();
  await answerConfirmation(secondTab, "Yes");

  await expectTokens(secondTab, ["Tolino"]);
  await expect(secondTab.getByText("An error occurred.")).toHaveCount(0);
});
