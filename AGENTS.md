# AGENTS.md

## Code Review Rules

- Review the PR diff for actionable correctness, security, data-loss, and deployment regressions; cite the changed file/line and concrete impact.
- Preserve authentication boundaries, persisted data compatibility, and the project's documented build/test/deploy contracts. Adapt shared patterns to this project's stack.
- Report missing behavioral coverage where it would catch a specific regression; leave formatting and mechanical checks to CI.

## Codex automation

Use native Codex GitHub reviews and `@codex` PR tasks with ChatGPT sign-in.
Setup: https://github.com/mucsi96/skeleton-app/blob/main/docs/codex-automation.md
Skeleton sync: follow `.github/prompts/sync-skeleton.md` in a weekly scheduled task.

!IMPORTANT: Avoid using comments which are trivial or obvious. If comment is needed means the code is not clear enough.

## General Code style

The target stack is Angular and Java/Spring Boot (GraalVM native). The November
2026 React migration is reverted; do not introduce React or Rust through skeleton
alignment or dependency maintenance. See `docs/stack-rollback.md`.

- Avoid fallback values that hide missing data - prefer crashes over silent incorrect behavior
- Prefer functional programming over procedural
- Avoid variable mutations - create new values instead of modifying existing ones
- Never use imperative loops (`for`, `while`) - use functional methods instead
- Prefer immutable data transformations over in-place modifications

## Java Code style
- Prefer using lombok
- Prefer using builder for models
- Prefer constructor injection with lombok
- Use Stream API instead of loops (`stream().map()`, `filter()`, `reduce()`, `flatMap()`, `findFirst()`, `anyMatch()`, `allMatch()`, etc.)
- Never mutate collections - use `Stream.concat()` or create new collections instead of `add()`/`addAll()`
- Use `final` for variables
- Prefer JPA projection interfaces over `Object[]` for native query results

## TypeScript Code style
- Use `const` for all variables
- Never use `push` - use spread operator (`[...arr, newItem]`) or functional methods
- Use functional array methods (`map`, `filter`, `reduce`, `flatMap`, `find`, `some`, `every`, etc.)

## Testing Code style
- Try testing from users perspective.
- Use role based selectors and selectors based on accesibility
- Avoid using `page.locator` or `page.waitForSelector` in favor of semantic selectors (`getByRole`, `getByLabel`, `getByText`, etc.)
- Avoid asserting loading state as it is not reliable
- Prefer using Playwright for end-to-end tests with TypeScript in test folder
- Don't use assertion messages
- Test every feature using E2E tests with playwright inline with existing tests

## Angular Code style
- Make sure the UI is testable using role based selectors and selectors based on accesibility
- Follow functional programming patterns from TypeScript Code style section
- Prefer using Angular Material components
- Prefer using Angular signal / resource for state management
- Follow `@mucsi96/angular-material-theme`'s documented button-color API: use `bt-color="primary|success|warn|error"` on `mat-flat-button`, `mat-raised-button`, `mat-fab` (including extended FABs), and `mat-mini-fab`, including anchor buttons. Use `[attr.bt-color]` for dynamic tones; no directive import is needed.
- Solid buttons default to primary. Use `error` for destructive actions, `warn` for caution, and `success` for positive outcomes. Material's legacy `color="warn"` means error/red, not the theme's orange `bt-color="warn"`; migrate solid buttons accordingly.
- For an arbitrary solid-button color, set only `--bt-button-bg` without `bt-color`. Let the theme derive label contrast and hover colors; do not override Material container/label/state-layer color tokens, `--mat-sys-primary`, or button `background`, `color`, and `:hover` separately. Keep the intended button variant; raised buttons support the same API and retain elevation.
- The `bt-color` API does not cover text, outlined, icon, or menu buttons. Use their documented Material APIs instead; do not apply solid-button color workarounds to them. Check the installed theme README when upgrading or changing component styles.
- Prefer putting styles and templates to separate files
- Use angular resources core method when necessary
- Do  not use ::ng-deep
- Avoid using enum in TS. Prefer using string literals
- Always using new Angular templates
- Using rxjs is not allowed

## Design guidelines
- Prefer using Angular Material components
- Avoid using "Loading..." in favor of skeleton loaders

## Project Overview

This is a language learning application that uses spaced repetition to help users learn languages through digital flashcards created from PDF documents. The app combines traditional spaced repetition with AI-powered features for translations, audio generation, and contextual examples.

## Architecture

**Backend**: Spring Boot 4 with Java 21 (built into a GraalVM native image), PostgreSQL database, local file storage, Azure cloud services, OpenAI API integration, Google Gemini API integration, ElevenLabs Voices integration
**Frontend**: Angular with Material UI, gateway-managed Entra sessions, TypeScript

### Key Technologies
- **Spaced Repetition**: Uses FSRS (Free Spaced Repetition Scheduler) algorithm via ts-fsrs library
- **AI Integration**: OpenAI GPT-4.1 for translations, ElevenLabs Voices and Google Gemini TTS for audio, Google Gemini API for example images
- **Cloud Services**: Local file system for PDFs/assets storage, Azure AD for authentication
- **PDF Processing**: Apache PDFBox for text extraction and document processing

## Development Commands

### Frontend (Angular)
```bash
cd client/
npm run start       # Development server
npm run build       # Production build
npm run watch       # Development build with watch mode
```

### Backend (Spring Boot)
```bash
cd server/
./mvnw spring-boot:run              # Run development server
./mvnw test                         # Run tests
./mvnw clean compile               # Clean and compile
```

Local development still runs on a plain JVM. The native image is built only by
the container build, which also runs the JVM unit tests first - see **Native
image and the baked-in Spring profile** below.

### Testing
```bash
cd test/
npm test                    # Run all Playwright tests
npm run test:headed         # Run tests with browser visible
npm run test:ui             # Run tests with Playwright UI
npm run test:debug          # Run tests in debug mode
```

### Docker Development
```bash
docker-compose up           # Start all services
docker-compose up -d        # Start in background
```

## Native image and the baked-in Spring profile

The server is compiled ahead of time into a GraalVM native executable linked
against musl, so there is no JRE in the runtime image and startup is in the tens
of milliseconds rather than seconds.

Ahead-of-time processing resolves bean definitions at build time, which means
the active Spring profile is decided by the build, not by the environment:
Spring AOT emits an `EnvironmentPostProcessor` that activates the profile the
image was built with. `SPRING_PROFILES_ACTIVE` is no longer read at runtime, and
`test/test-pod.yaml` no longer sets it. Build one image per profile with the
`SPRING_PROFILE` build argument - `test` for the e2e pod, `prod` for the image
published to GHCR:

```bash
podman build --build-arg SPRING_PROFILE=test \
  -t localhost/learn-language-server:test server
```

Build-time details that live in `server/pom.xml` and are easy to trip over:

- AOT processing refreshes the application context, so every placeholder an
  auto-configuration condition reads has to resolve during the build. The
  `process-aot` execution supplies build-time stand-ins for them and turns the
  Key Vault property source off, so the build never reaches out to Azure. The
  stand-ins are not baked into the image; they only have to make the same
  conditions match as the real values do at runtime. A new required environment
  placeholder read by a condition means adding it there too. Placeholders that
  are only read while creating beans (`${db-url}`, the AI API keys and base
  URLs, `${STORAGE_DIRECTORY}`) are resolved at runtime as before and need
  nothing. `MOCK_OAUTH2_SERVER_URI` is the one test-profile placeholder a
  condition reads (Spring Security's `IssuerUriCondition`), which is why it has
  a stand-in.
- Spring AOT generates bean-definition classes into the packages of the
  configuration classes it processes, including the signed Spring Cloud Azure
  jars. Mixing generated (unsigned) and signed classes in one package makes the
  native-image builder throw `SecurityException: ... signer information does not
  match`, so the builder is pointed at `server/native-image.security`, which
  disables jar signature verification.
- Jars can ship a `META-INF/native-image/.../native-image.properties` that forces
  classes to build-time initialization. When such a class holds on to objects of
  types that are still initialized at run time, the builder fails with
  `UnsupportedFeatureException: An object of type ... was found in the image
  heap`. `--initialize-at-build-time` in the `native-maven-plugin` config covers
  the Jackson core classes `azure-core` leaves behind that way. Note that a build
  cannot undo such a directive: `exclude-config` does not apply to
  `native-image.properties`, and `initialize-at-run-time` for the same class is
  rejected outright. That is why `azure-core` is pinned ahead of the version the
  Azure BOM selects - the BOM's 1.58.0 forces SLF4J and logback to build-time
  initialization, which is irreconcilable with Spring Boot setting logging up at
  run time. Check this again when the Azure BOM moves.
- The Azure SDK's `ExpandableStringEnum` constants are built by instantiating the
  subclass reflectively, and `fromString` returns `null` rather than failing when
  it cannot. Missing reflection metadata therefore surfaces as every constant of
  a class being `null` and a `NullPointerException` far from the cause.
  `AzureNativeHints` registers the subclasses azure-identity does not ship
  metadata for.
- azure-core decides how to read a response body by asking the model class
  whether it declares the `fromXml` / `fromJson` pair azure-xml and azure-json
  generate, and it asks with `Class.getDeclaredMethods()`. In a native image that
  returns nothing for a class with no reachability metadata, so the answer is
  silently "no" and azure-core falls back to Jackson - for XML that means an
  `XmlMapper`, and jackson-dataformat-xml is not on the classpath, so the call
  dies with a `NoClassDefFoundError`. The SDK ships metadata for most of its
  models but not all. `AzureNativeHints` scans `com.azure` and registers every
  `XmlSerializable`, `JsonSerializable` and `HttpResponseException` instead of
  naming the ones missing today, so an SDK upgrade cannot reintroduce this.
- The Key Vault property source is configured by an `EnvironmentPostProcessor`
  that runs before there is an application context and reads its own settings
  with a plain `Binder` over `AzureKeyVaultSecretProperties`. Nothing in the
  framework infers that, and the auto-configuration that would otherwise
  contribute the binding metadata for that type never matches here - it is
  conditional on `spring.cloud.azure.keyvault[.secret].endpoint`, while this
  application configures the endpoint under `...secret.property-sources[0]`. With
  no members in the image the binder binds nothing, and an absent binding is
  indistinguishable from an empty configuration, so the post-processor quietly
  concludes there is no property source to add. Nothing fails at that point: the
  image starts and then dies much later on the first secret-backed placeholder.
  `KeyVaultPropertySourceNativeHints` supplies the metadata. Only the prod
  profile reads secrets from Key Vault, so no test covers this - after changing
  anything about the Key Vault configuration, check that the generated
  `target/spring-aot/main/resources/META-INF/native-image/**/reachability-metadata.json`
  still carries `AzureKeyVaultSecretProperties` and
  `AzureKeyVaultPropertySourceProperties` with their accessors.
- The Anthropic and OpenAI SDKs are Kotlin, and their Jackson mapper binds
  Kotlin classes through `kotlin-reflect`. Without reflection metadata that
  fails not as a missing-reflection error but as
  `KotlinReflectionInternalError: Could not compute caller for function`, at
  request time, on every call to the model. `AnthropicNativeHints` and
  `OpenAiNativeHints` register the SDK model packages this application and
  Spring AI use; the beta, assistants, realtime and admin surfaces stay out of
  the image. The OpenAI SDK does ship its own agent-recorded metadata, but it
  registers all 25k of its classes and by itself exhausts the builder's heap,
  so the build excludes it (`--exclude-config` in `native-maven-plugin`). The
  Anthropic SDK's shipped `reflect-config.json` (since 3.x, mostly the beta
  API) is excluded the same way; its kotlin-reflect config is kept. The
  Google GenAI SDK's metadata is generated per type and complete, so it is
  used as shipped, and Spring AI's own `ElevenLabsRuntimeHints` registers the
  ElevenLabs API types. `ApplicationModelNativeHints` covers this application's
  own Jackson-bound types: the JSONB payloads, the structured-output records the
  services declare, and the records third-party REST responses are read into.
  All of them scan packages rather than naming classes, so a new model type or
  response record needs no hint of its own.
- Every reflectively registered class is reachable, and the builder's memory
  and time grow with the reachable set. When a build starts failing with the
  image generator watchdog aborting on "no activity" next to a nearly full
  heap, that is memory, not a deadlock: look at the "types registered for
  reflection" line and find which jar's shipped metadata or which hint grew.
- Liquibase computes changeset checksums by invoking every parameter getter of
  each change class reflectively. The reachability-metadata repository's
  liquibase-core configuration lists those getters per class as the tracing
  agent recorded them from some other changelog, so a change type this
  changelog uses with a parameter that recording never touched fails at
  startup with `MissingReflectionRegistrationError` - after the database
  connection, before any table is touched, and only in the container log.
  `LiquibaseNativeHints` registers the change, precondition and SQL generator
  packages wholesale so a new change type needs nothing.
- Hibernate instantiates the Hypersistence `JsonBinaryType` behind the JSONB
  columns by looking up its constructor reflectively, and the Hypersistence
  jar's own metadata covers only the PostgreSQL `PGobject` it writes through.
  `HypersistenceNativeHints` registers its type package. Hypersistence also
  deep-copies every JSONB value it loads, for dirty checking, and its default
  serializer does that through Java serialization - which a native image only
  supports for classes registered for it, down to the collections inside the
  value, so the first card loaded fails with `UnsupportedFeatureError:
  SerializationConstructorAccessor class not found`. (It is not an option to
  drop `Serializable` from the model classes: the default serializer refuses a
  value that is not `Serializable` outright.) `application.yml` therefore
  points `hypersistence.utils.json.serializer` at
  `JacksonCloningJsonSerializer`, which copies through a Jackson round trip.
- A native image has no bytecode provider, so Hibernate cannot generate the
  proxy classes it uses for lazy to-one associations (`Document.source`,
  `Source.group`, ...): the first load of such an entity fails with
  "Generation of HibernateProxy instances at runtime is not allowed when the
  configured BytecodeProvider is 'none'". The `hibernate-maven-plugin`
  enhances the entities at build time, and enhanced entities load lazy
  associations through their own bytecode instead. The JVM build is enhanced
  too, so the two run the same entity classes.
- `hibernate-processor` generates a static metamodel class (`Card_`) next to
  every entity, and Hibernate fills in its constants at startup by setting the
  class's static fields reflectively. Spring's JPA AOT support registers the
  entities but not these companions, and Hibernate treats an unreachable one
  as absent without a warning, so every constant stays `null` and the first
  Criteria query or `Specification` that uses one fails with a bare
  `NullPointerException` in Hibernate's SQM path resolution.
  `JpaStaticMetamodelNativeHints` registers their fields.
- The fonts embedded in the study-session PDF and the glyph lists, AFM metrics,
  CMaps and ICC profile PDFBox and FontBox load lazily are classpath resources
  nothing registers by itself; `ClassPathResourceNativeHints` does.
- PDF rendering and photo preprocessing go through Java2D, whose native half
  (`libawt`, `libfontmanager`, `libjavajpeg`, ...) the native-image builder
  copies next to the executable. The Dockerfile ships those `.so` files
  alongside the binary and installs `freetype` and `fontconfig`, which they
  link against. Those libraries reach back into Java through JNI, and GraalVM
  registers only what AWT initialization needs, not what the drawing
  pipelines look up on first use: rendering a PDF page failed with
  `NoSuchFieldError: sun.java2d.pipe.ShapeSpanIterator.pData` at the first
  filled shape, and the next lookup is on a class the library reaches
  through an object rather than by name, so no list derived from the
  libraries is complete. `Java2dNativeHints` registers the Java2D packages
  wholesale, enumerated from the JDK's `java.desktop` module at build time,
  plus the classes the libraries look up by name outside them, listed in
  `native/java2d-jni-classes.txt` with the commands that derived it, plus
  every superclass, since JNI resolves inherited fields through them.
  Regenerate the list after a JDK upgrade. PDFBox also decodes font names
  with Windows-1252, a charset a native image omits by default, hence
  `-H:+AddAllCharsets`.

Spring Cloud Azure needs one workaround in application code:
`AzureGlobalPropertiesConfiguration` re-declares the `AzureGlobalProperties`
bean. Spring Cloud Azure registers it from an `ImportBeanDefinitionRegistrar`
using a lambda instance supplier, which AOT cannot turn into generated code, so
it drops the bean and the image fails to start with "required a bean of type
AzureGlobalProperties that could not be found". See the class comment for why it
uses its own bean name. That workaround turns on Spring Cloud Azure's
registration order, which is not a public contract, so smoke-test the image
whenever `spring-cloud-azure-dependencies` moves - a change there could drop the
bean again with no compile-time signal.

The image is deliberately not built with `--static`. A fully static binary links
but then segfaults the moment it starts in the container - before GraalVM
installs its own segfault handler, so with no output whatsoever, which looks
exactly like a container that silently never starts.

Native compilation uses a 14 GiB builder heap and four workers; Maven in the
Docker build is capped at 512 MiB. Both native-build CI jobs provision 8 GiB of
swap on their 16 GB runners for peak compiler memory. A 12 GiB builder heap
failed with Java heap exhaustion during universe construction; the uncapped
build also exhausted runner memory. Local native builds need comparable RAM
and swap. These build limits are separate from the runtime executable's 512 MiB
heap cap. The NIK base image is digest-pinned so compiler upgrades are explicit.

### Reproducing AOT problems without a native build

Most AOT problems reproduce without waiting for a native compile (which takes
several minutes). Run the AOT-processed application on a normal JVM:

```bash
cd server
mvn -Pnative package -DskipTests -Dapp.profile=test
java -Dspring.aot.enabled=true -jar target/learnlanguage-0.0.1-SNAPSHOT.jar
```

That exercises the generated context - missing bean definitions, profile and
condition mismatches - in seconds. Only class-initialization and reflection
problems need the real `mvn -Pnative native:compile`. The container build links
against musl; to compile on a regular Linux workstation with a GraalVM JDK on
the `PATH`, pass `-Dnative.libc=glibc`.

Types that are only ever bound reflectively need explicit hints. Controller
request/response types, JPA entities and Spring Data repositories are covered by
the framework's own AOT processing and need nothing. Types read with a plain
`ObjectMapper` want `@RegisterReflectionForBinding` - or, here, to live in the
`model` package or as a nested record of a service, which
`ApplicationModelNativeHints` registers wholesale; types bound by a `Binder`
rather than Jackson want `BindableRuntimeHintsRegistrar`, which registers exactly
what `JavaBeanBinder` looks for over the whole class hierarchy - see
`KeyVaultPropertySourceNativeHints`.

### Release and image publishing

`publish-server` publishes numbered GHCR images only when
`get_next_version.outputs.hasNextVersion == 'true'`, tagging them with
`get_next_version.outputs.version`. Authentication uses `GITHUB_TOKEN` with
job-scoped `packages: write`. `publish-client` attaches the tested static artifact
to new client releases; it does not publish an image. Release tags use
`target_commitish: ${{ github.sha }}`.
The action always returns `version` and `tag`, including the current reachable
release when unchanged; `hasNextVersion` alone controls publication. Forward its
version output directly to deployment without a consumer-side tag lookup.
The workflow serializes publication and rollout; require numbered GHCR tags or
digests.
The server Dockerfile carries a GHCR source label and its package must be public
for anonymous Kubernetes pulls. Client deployment empties `$web` and `assets`, then
uploads only the latest assets before index to Azure. Downtime is intentional;
assets cache for one year and index uses `no-store`. Both charts consume `forward-auth-config.auth` and
reset former Helm values. See README for platform prerequisites and cutover.

## Core Entities

### Card
Primary entity representing flashcards with JSONB data containing:
- Word information (translation, gender, word type, examples)
- FSRS scheduling data (stability, difficulty, due date, state)
- Multilingual content (German base + English, Swiss German, Hungarian)
- Audio references and example images

### Source  
Represents PDF documents with metadata (name, fileName, startPage, bookmarkedPage)

### ReviewLog
Tracks review history and performance metrics for spaced repetition

## Key Services

### Backend Services
- **CardService**: Core flashcard CRUD operations, spaced repetition scheduling, statistics
- **TranslationService**: OpenAI-powered multilingual translations with context awareness
- **AudioService**: TTS audio generation and management  
- **DocumentProcessorService**: PDF text extraction and processing
- **FileStorageService**: Local file system storage for PDFs and assets

### Frontend Services
- **CardService**: Angular service for card state management and API interactions
- **SourcesService**: PDF source management and page navigation
- **BatchAudioCreationService**: Bulk audio generation with progress tracking
- **BulkCardCreationService**: Batch card creation workflows

## API Routes

### Key Endpoints
- `GET /api/sources` - List PDF sources
- `GET /api/sources/{id}/pages/{pageNumber}` - Process PDF page content
- `GET/POST/PUT/DELETE /api/cards` - Card CRUD operations
- `POST /api/translations` - AI-powered translations
- `POST /api/audio` - Generate pronunciation audio
- `GET /api/cards/due` - Spaced repetition due cards query
- `GET/PUT /api/pomodoro` - Restore/save the authenticated user's timer state with optimistic version checks
- `GET /api/source/{sourceId}/study-session` - Get today's existing study session (204 if none)
- `POST /api/source/{sourceId}/study-session` - Create or resume today's study session (idempotent)
- `POST /api/source/{sourceId}/study-session/restart` - Replace this source's current session with a fresh due-card queue and Pomodoro deadline
- `GET /api/source/{sourceId}/study-session/current-card` - Get next card for today's session
- `POST /api/source/{sourceId}/word-import` - Stage word candidates from an analyzer JSON word list (word triage sources only)
- `GET /api/source/{sourceId}/word-import` - Pending word candidates and triage stats
- `POST /api/source/{sourceId}/word-import/candidates/{id}/known|card|undo` - Decide or revert a candidate

### Frontend Routes
- `/` - Home dashboard with study overview
- `/sources` - Admin panel for managing PDF sources
- `/sources/:sourceId/page/:pageNumber` - PDF page viewer with word selection
- `/sources/:sourceId/study` - Flashcard study mode
- `/sources/:sourceId/word-import` - Swipe triage of imported word candidates
- `/in-review-cards` - Cards pending review

## Development Patterns

### Data Storage
- Uses JSONB for flexible card data structure in PostgreSQL
- Resource-based reactive patterns in Angular for efficient data loading
- Batch operations for bulk card and audio creation

### Authentication
- Per-app gateway-managed Entra sessions; OAuth tokens stay server-side
- Browser profile comes from `/oauth2/userinfo`; no browser OAuth library or tokens
- JWT validation remains in Spring; authenticated mutations require exact `app-origin`
- Dictionary/export retain their separately scoped API tokens and exact gateway exclusions
- API scope: `api-access`
- Roles: `readDecks`, `createDeck`

### AI Integration
- Context-aware translations between German, English, Swiss German, Hungarian
- Intelligent audio pronunciation generation
- Contextual example image generation

## Testing Strategy

The test suite uses Playwright for end-to-end testing covering:
- Bulk card/audio creation workflows
- Card editing and review functionality  
- Source management and page processing
- Study mode and spaced repetition logic
- User profile and authentication flows

Tests are located in the `test/tests/` directory with supporting utilities in `test/utils.ts`.

## Language Learning Features

### Spaced Repetition
- Cards have states: New, Learning, Review, Relearning
- FSRS algorithm tracks stability, difficulty, repetitions, lapses
- Due card queries optimized for study session efficiency

### Daily Study Sessions
- Study sessions are day-based: one current session per source per day; explicitly starting a new session replaces that queue while preserving cards and review history
- Sessions automatically resume when returning to the study page on the same day
- No session IDs in browser URLs - sessions are resolved server-side by source and date
- POST to create session is idempotent - returns existing today's session if one exists
- Starting or continuing a study session starts the 25-minute Pomodoro only if no countdown is active; paused timers stay paused. Its bottom progress bar, avatar-menu controls (Reset, Pause/Resume), and break announcement appear only on study routes. Reset affects only the countdown and preserves the study session, card order, current card, and partner turn. Running deadlines and paused remaining time persist on the backend per authenticated user across navigation, reloads, and app restarts; version checks reject concurrent stale writes. The full bar blinks on expiry (static with reduced motion) without interrupting study
- Sessions older than 1 day are automatically cleaned up

### Multilingual Support
- German as primary language with smart context-aware translations
- Proper grammar handling for gender, cases, word types
- Audio pronunciation support for all supported languages

### Content Creation
- Interactive PDF page viewer for word selection
- Bulk operations for efficient card creation
- Word triage sources (`wordTriage` source type) hold no document and accept vocabulary cards only; their words come from an imported analyzer JSON
- Word list import with swipe/keyboard triage: known words go to the known words table, unknown ones become draft vocabulary cards
- AI-generated contextual examples and images
