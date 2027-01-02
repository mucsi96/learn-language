// Audio collections and their Stories page, which lists the stories in the collection's folder.
import type { Page } from "@playwright/test";
import { createSource, type SourceRow } from "./db.ts";

/** Adds an audio collection at the level A2. */
const createCollection = (source: Pick<SourceRow, "id" | "name" | "collectionPath"> & Partial<SourceRow>) =>
  createSource({ languageLevel: "A2", sourceType: "AUDIO_COLLECTION", cardTypes: "VOCABULARY", ...source });

/** Adds the audio collection "Other stories" with the folder "other-stories/", by default at the level A2. */
export const createOtherStories = (languageLevel: string | null = "A2") =>
  createCollection({
    id: "other-stories",
    name: "Other stories",
    languageLevel,
    collectionPath: "other-stories/",
  });

/** The audio collection that `createDeutschLernen` adds. */
export const deutschLernen = {
  id: "deutsch-lernen-durch-horen-a1-a2",
  name: "Deutsch lernen durch Hören A1–A2",
  collectionPath: "stories/deutsch-lernen-durch-hoeren-a1-a2/",
};

export const createDeutschLernen = () => createCollection(deutschLernen);

/** The text of a story with the title `title`. */
export const storyText = (title: string) => `${title}\n\nWir sehen ein Haus. Wir sehen ein Haus.`;

/** The address of the Stories page of the source with the identifier `id`. */
export const storiesPage = (id: string) => `/sources/${id}/stories`;

export const storyTable = (page: Page) => page.getByRole("table", { name: "Source content", exact: true });
export const storyLinks = (page: Page) => storyTable(page).getByRole("link");
export const storyLink = (page: Page, title: string) =>
  storyTable(page).getByRole("link", { name: title, exact: true });

export const searchContent = (page: Page) => page.getByRole("searchbox", { name: "Search content", exact: true });
/** The link `name` above the heading of the pages about a source's stories. */
export const contentLink = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Content navigation", exact: true }).getByRole("link", { name, exact: true });

export const refreshCatalogue = (page: Page) => page.getByRole("button", { name: "Refresh catalogue", exact: true });
export const discovering = (page: Page) => page.getByRole("status", { name: "Discovering content", exact: true });
export const discoveryFailed = (page: Page) =>
  page.getByRole("alert").filter({ hasText: /^Content discovery failed\. Please retry\.$/ });
export const retry = (page: Page) => page.getByRole("button", { name: "Retry", exact: true });

/** The notification of a failure, which begins with "An error occurred.". */
export const failureNotification = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: /^An error occurred\./ });
