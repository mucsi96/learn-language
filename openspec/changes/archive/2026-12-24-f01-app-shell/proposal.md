## Why

Backlog item **F01 `app-shell` (new)** - Signed-in app shell.

Every later feature of Learn Language lives inside the same frame: a header that leads home, the
learner's profile with the menu that later items fill, page titles that tell browser tabs apart,
and data that only the signed-in learner, working on the app's own site, can read or change. This
item builds that frame first so each following increment only adds its own page and menu entry.

## What Changes

- A header on every page with a "Learn language" link to the home page and a "Profile menu" button
  showing the learner's initials; the menu shows the learner's full name.
- Browser tab titles: "Learn language" on the home page and "<page> | Learn language" on other
  pages.
- Signing in is handled entirely before the app loads: bookmarked addresses and reloads work for a
  signed-in learner, and the app keeps no sign-in secrets in the browser.
- The learner's data can be read only with a valid sign-in, and changed only by requests that come
  from the app's own site.
- A failed data request shows "An error occurred." with its reason; requests the service
  temporarily turns away for being too frequent are retried quietly.
- After a release, the next visit loads the new app; unchanged versioned asset files stay cached.
- The app can be installed to a device's home screen as "Learn Language".
- Client usage telemetry is sent to the app's own site under the name learn-language-client.
- This item delivers only the home page and no data of its own. The rules for other pages (deep
  links, the return-home link, "<page> | Learn language" titles) and for data requests (sign-in
  and same-site checks, error notification, rate-limit retries) apply to every later page and
  request, and are verified with the first page, read and change a later item adds.

## Capabilities

### New Capabilities

- `app-shell`: the signed-in frame of the app - header, profile, page titles, access protection,
  error notification and retry of rate-limited requests, freshness after releases, installability
  and usage telemetry.

### Modified Capabilities

None.

## Impact

- Learners see the same header and profile on every page; later items add the Sources, Review
  cards, Settings and Model usage menu entries.
- Nobody without a valid sign-in can read or change learning data, and another website cannot make
  changes on the learner's behalf.
- Releases reach learners on their next visit without clearing caches.
