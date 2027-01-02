# Learn Language

Learn Language is a personal web app for learning German with spaced-repetition flashcards created
from learning sources such as PDF textbooks.

![The study dashboard: a tile per source with its new, learning, review and relearning cards due today](docs/screenshots/dashboard.png)

## How it is built

Learn Language is built from its [OpenSpec](https://github.com/Fission-AI/OpenSpec) specifications
by the software factory. `openspec/specs/` holds the behavior that is built, `openspec/changes/` the
changes in progress, and `openspec/config.yaml` the workflow: each change is specified, planned,
implemented step by step and archived in small pull requests. See [AGENTS.md](AGENTS.md) for the
project's rules and skills.

| Part | Stack |
| --- | --- |
| `server/` | Rust: Axum on Tokio, Diesel (`diesel-async`) on PostgreSQL, review scheduling with [FSRS](https://github.com/open-spaced-repetition/fsrs-rs) (`fsrs` crate) |
| `client/` | React with TanStack Query, shadcn/ui and Tailwind CSS, built with Vite |
| `test/` | End-to-end tests against a Podman test pod: Playwright Test (`ui`) and Vitest (`api`) |

## Run it locally

You need the Rust toolchain in `server/rust-toolchain.toml`, Node.js from `.nvmrc` and Podman.

```bash
scripts/install_dependencies.sh   # server build, client and test dependencies, Chromium
scripts/pod_up.sh                 # builds the images and the client, starts the test pod
```

`pod_up.sh` prints the address the app is served at. The pod runs the server, PostgreSQL, mocks
of the OIDC provider, the AI providers and the story storage, and the built client behind Traefik, as
in production. Stop it with `scripts/pod_down.sh`.

## Test it

With the pod running:

```bash
cd test
npm test          # `api` tests (Vitest), then `ui` tests (Playwright Test)
```

The server's own checks run without the pod:

```bash
cd server
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

and the client's with `npm run lint` and `npm run build` in `client/`.

## License

Learn Language is licensed under the [MIT License](LICENSE).
