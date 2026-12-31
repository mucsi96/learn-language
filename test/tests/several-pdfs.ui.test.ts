import type { Page } from "@playwright/test";
import { addPdf, createPdfSource, lastVisited } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import { goToPage, loadingPage, nextPage, pageContent, pageField, pageText, previousPage } from "../source-pages.ts";

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

const teil2 = pdfSaying("Teil 2, Seite 1", "Teil 2, Seite 2", "Teil 2, Seite 3");

test("an address without a PDF opens the PDF shown last", async ({ page }) => {
  await createPdfSource({ id: "kursbuch", name: "Kursbuch", fileName: "Teil 1.pdf", pdf: textbook(29) });
  await addPdf({ sourceId: "kursbuch", fileName: "Teil 2.pdf", pdf: teil2, lastVisitedPage: 1 });

  await page.goto("/sources/kursbuch/pages/2");

  await expect(pageText(page, "Teil 2, Seite 2")).toBeVisible();
  expect(await lastVisited("kursbuch")).toEqual({ page: 2, fileName: "Teil 2.pdf" });
});

test("turning pages stays in the PDF the address names, whatever another window shows", async ({ page, context }) => {
  await createPdfSource({ id: "kursbuch", name: "Kursbuch", fileName: "Teil 1.pdf", pdf: textbook(29) });
  await addPdf({ sourceId: "kursbuch", fileName: "Teil 2.pdf", pdf: teil2, lastVisitedPage: 1 });
  await page.goto("/sources/kursbuch/pages/9?pdf=Teil+1.pdf");
  await expect(pageText(page, "Seite 9")).toBeVisible();
  expect(await lastVisited("kursbuch")).toEqual({ page: 9, fileName: "Teil 1.pdf" });

  const otherWindow = await context.newPage();
  await otherWindow.goto("/sources/kursbuch/pages/1?pdf=Teil+2.pdf");
  await expect(pageText(otherWindow, "Teil 2, Seite 1")).toBeVisible();
  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(page).toHaveURL("/sources/kursbuch/pages/10?pdf=Teil+1.pdf");

  await previousPage(page).click();

  await expect(pageText(page, "Seite 9")).toBeVisible();
  await expect(page).toHaveURL("/sources/kursbuch/pages/9?pdf=Teil+1.pdf");

  await goToPage(page, "20");

  await expect(pageText(page, "Seite 20")).toBeVisible();
  await expect(pageField(page)).toHaveValue("20");
  await expect(page).toHaveURL("/sources/kursbuch/pages/20?pdf=Teil+1.pdf");
});

test("a PDF of another source is reported", async ({ page }) => {
  await createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    fileName: "A1_SD1_Wortliste_02.pdf",
    pdf: textbook(29),
    lastVisitedPage: 9,
  });
  await createPdfSource({
    id: "goethe-b1",
    name: "Goethe B1",
    fileName: "Goethe-Zertifikat_B1_Wortliste.pdf",
    pdf: textbook(29),
  });

  await page.goto("/sources/goethe-a1/pages/1?pdf=Goethe-Zertifikat_B1_Wortliste.pdf");

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(loadingPage(page)).toHaveCount(0);
  await expect(pageContent(page)).toHaveCount(0);
  expect(await lastVisited("goethe-a1")).toEqual({ page: 9, fileName: "A1_SD1_Wortliste_02.pdf" });
});
