/** Names of entries a browser-side sign-in may have stored. */
const signInPrefix = "oidc."

/**
 * Deletes every stored sign-in entry: the gateway signs the learner in, so the
 * browser must hold no sign-in state of its own. Other entries are kept.
 */
export function removeSignInEntries(storage: Storage): void {
  Object.keys(storage)
    .filter((key) => key.startsWith(signInPrefix))
    .forEach((key) => storage.removeItem(key))
}
