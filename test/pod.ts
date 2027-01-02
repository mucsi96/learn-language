// Node only: where the test pod is, and control over its own containers for outage scenarios.
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { parseEnv, promisify } from "node:util";

const run = promisify(execFile);

/** The addresses scripts/pod_up.sh wrote for the pod it started. */
function readPodEnv(): Record<string, string | undefined> {
  try {
    return parseEnv(readFileSync(new URL("./.pod.env", import.meta.url), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error("Start the test pod with scripts/pod_up.sh");
    }
    throw error;
  }
}

function required(env: Record<string, string | undefined>, key: string): string {
  const value = env[key];
  if (!value) throw new Error(`test/.pod.env has no ${key}; start the test pod with scripts/pod_up.sh`);
  return value;
}

const env = readPodEnv();

export const pod = {
  name: required(env, "POD_NAME"),
  /** Traefik, the app's entry point; the API is under `/api`. */
  baseUrl: required(env, "BASE_URL"),
  dbPort: Number(required(env, "DB_PORT")),
  oidcUrl: required(env, "OIDC_URL"),
  /**
   * The server itself, as apps in the same cluster reach it; only for its `/internal` routes.
   */
  serverUrl: required(env, "SERVER_URL"),
  /** The stand-in for the AI providers, for `ai.ts`. */
  aiUrl: required(env, "AI_URL"),
  /** The stand-in for the story storage, for `story-storage.ts`. */
  storyStorageUrl: required(env, "STORY_STORAGE_URL"),
};

/** `podman kube play` names each container `<pod>-<container>`. */
const containerName = (container: string) => `${pod.name}-${container}`;

/**
 * Freezes a container while `action` runs, so it accepts connections but never
 * answers, then resumes it even when `action` fails.
 */
export async function whilePaused<T>(container: string, action: () => Promise<T>): Promise<T> {
  await run("podman", ["pause", containerName(container)]);
  try {
    return await action();
  } finally {
    await run("podman", ["unpause", containerName(container)]);
  }
}

/** Restarts a container and waits until it is healthy again, for at most 20 seconds. */
export async function restart(container: string): Promise<void> {
  await run("podman", ["restart", containerName(container)]);
  await becomeHealthy(container);
}

/**
 * Stops a container while `action` runs, then starts it again even when `action` fails, and waits until it is healthy,
 * for at most 20 seconds.
 */
export async function whileStopped<T>(container: string, action: () => Promise<T>): Promise<T> {
  await run("podman", ["stop", containerName(container)]);
  try {
    return await action();
  } finally {
    await run("podman", ["start", containerName(container)]);
    await becomeHealthy(container);
  }
}

/** Waits until a container that was just started is healthy, for at most 20 seconds. */
async function becomeHealthy(container: string): Promise<void> {
  const deadline = Date.now() + 20_000;
  while (!(await isHealthy(container))) {
    if (Date.now() > deadline) throw new Error(`${container} did not become healthy after its start`);
    await delay(200);
  }
}

/** Runs the container's health check now, whatever its schedule. */
function isHealthy(container: string): Promise<boolean> {
  return run("podman", ["healthcheck", "run", containerName(container)]).then(
    () => true,
    () => false,
  );
}
