// Node only: the short minute that the limits per minute have in the test pod.
import { restart } from "./pod.ts";

/** How long work counts towards the limits per minute, in milliseconds: `RATE_LIMIT_MINUTE_MS` in test-pod.yaml. */
const minute = 2_000;

/** Long enough for waiting work to be made in the next minute, in milliseconds. It tries again every second. */
export const nextMinute = 10_000;

/** After this many milliseconds, work that still waited would have been made: the minute, and one more try. */
export const minuteAndATry = minute + 1_500;

/**
 * Whether `later` came a minute after `earlier`. Half a second less will do, because a request is seen a little
 * later than its turn, and not always equally late.
 */
export const isAMinuteLater = (earlier: Date, later: Date): boolean =>
  later.getTime() - earlier.getTime() >= minute - 500;

/** Makes the server forget the work of the tests before, which would count for a minute. */
export const forgetEarlierWork = (): Promise<void> => restart("server");
