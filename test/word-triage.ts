// Word triage sources and their Import Words page, which shows the word to decide on next.
import type { Page } from "@playwright/test";
import { createSource } from "./db.ts";

/** Adds a word triage source at the level A1. */
export const createWordTriage = (id: string, name: string) =>
  createSource({ id, name, languageLevel: "A1", sourceType: "WORD_TRIAGE", cardTypes: "VOCABULARY" });

/** Adds the word triage source "Word Triage A1" with the identifier word-triage-a1. */
export const createWordTriageA1 = () => createWordTriage("word-triage-a1", "Word Triage A1");

/** The address of the Import Words page of the source with the identifier `id`. */
export const wordsPage = (id: string) => `/sources/${id}/words`;

/** The name of the source, which the page shows below its main heading. */
export const sourceName = (page: Page, name: string) => page.getByRole("main").getByText(name, { exact: true });
export const backToSources = (page: Page) => page.getByRole("link", { name: "Back to sources", exact: true });
export const loadingWords = (page: Page) => page.getByRole("status", { name: "Loading word queue", exact: true });

/** The heading below the main one: the word that is next, or what the page shows instead. */
export const subheading = (page: Page, name: string) => page.getByRole("heading", { level: 2, name, exact: true });
export const remaining = (page: Page, count: number) => page.getByText(`Remaining: ${count}`, { exact: true });
