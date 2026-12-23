// `api` tests: every test starts from empty tables and no stored files.
import { beforeEach } from "vitest";
import { resetState } from "./db.ts";
import { cleanupStorage } from "./storage.ts";

beforeEach(async () => {
  await resetState();
  cleanupStorage();
});
