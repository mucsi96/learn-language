// The story storage's stand-in in the test pod (mock_story_storage/server.mjs):
// which files it has, how it behaves, and what it was asked.
import { pod } from "./pod.ts";

/** A file in the storage by its whole name, such as "other-stories/209-brezel/text.txt". */
export type StoredFile = { name: string; text: string };

/** Empties the storage and forgets every request. It then answers at once and refuses nothing. */
export function resetStoryStorage(): Promise<void> {
  return post("reset");
}

/** Puts `files` into the storage, in place of any of the same name. They are listed in the order they were first put there. */
export function storeFiles(...files: StoredFile[]): Promise<void> {
  return post("control", { files });
}

/** The two files of a complete story in `folder`, such as "other-stories/209-brezel/". */
export const storyFiles = (folder: string, text: string): StoredFile[] => [
  { name: `${folder}audio.mp3`, text: "a recording" },
  { name: `${folder}text.txt`, text },
];

/** Removes everything whose name begins with `folder` from the storage. */
export function removeFolder(folder: string): Promise<void> {
  return post("control", { removed: [folder] });
}

/** Makes the storage hand out its list of files in parts of `pageSize` files. */
export function listInParts(pageSize: number): Promise<void> {
  return post("control", { pageSize });
}

/** Makes the storage refuse access, or give it again. */
export function refuseStorageAccess(refusing = true): Promise<void> {
  return post("control", { refusing });
}

/** Holds back every answer of the storage until `releaseStorage` or the next test. */
export function holdStorage(): Promise<void> {
  return post("hold");
}

/** Lets the storage answer what was held back, and everything after it. */
export function releaseStorage(): Promise<void> {
  return post("release");
}

/** Every file in the storage, in the order they are listed. */
export const storedFiles = (): Promise<StoredFile[]> => read("files");

/** A request the storage was sent: its method, and its path with the query. */
export type StorageRequest = { method: string; url: string };

/** Every request the storage was sent, in the order they came. */
export const storageRequests = (): Promise<StorageRequest[]> => read("requests");

/** What the mock answers at `/<endpoint>`. */
async function read<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${pod.storyStorageUrl}/${endpoint}`);
  if (!response.ok) throw new Error(`Mock story storage ${endpoint} failed: ${response.status}`);
  return (await response.json()) as T;
}

/** Posts `settings` to the mock's control endpoint `/<endpoint>`. */
async function post(endpoint: string, settings: unknown = {}): Promise<void> {
  const response = await fetch(`${pod.storyStorageUrl}/${endpoint}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(settings),
  });
  if (!response.ok) throw new Error(`Mock story storage ${endpoint} failed: ${response.status}`);
}
