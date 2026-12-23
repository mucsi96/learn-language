# learn-language

Tools for language learning.

Learn Language turns German learning material (word lists, book pages, imported sources) into
flash cards with translations, example sentences, images and audio, and schedules their study.

## Migration

This branch, `rewrite`, rebuilds the application on a new stack: a Rust server (Axum, Diesel on
PostgreSQL) and a React client (TanStack Query, shadcn/ui), on the template of
[film-tracker](https://github.com/mucsi96/film-tracker). The legacy application (Angular and Java/Spring
Boot) stays on `main` until the migration is complete and the new application replaces it in place:
same name, same Kubernetes releases, same database schema `learn_language`.

The migration is carried out by a software factory, one small OpenSpec change at a time
(`openspec/`). Each change ports a feature with its legacy end-to-end tests, so users, the KOReader
plugin and film-tracker don't notice the switch. Until cutover, nothing deploys: every publishing and
deploying job in `.github/workflows/pipeline.yml` waits for the repository variable
`DEPLOY_ENABLED`. See `AGENTS.md` for the conventions.

## Development

Install the toolchains at the versions in `server/rust-toolchain.toml` and `.nvmrc`, and Podman.
Then install the dependencies and the agent skills:

```bash
scripts/install_dependencies.sh
npx skills install
```

## Tests

The end-to-end suite runs against a Podman test pod with the real server, PostgreSQL, a mock OIDC
provider and the built client behind Traefik:

```bash
scripts/pod_up.sh          # build the images and the client, start this checkout's pod
(cd test && npm test)      # API tests (Vitest), then UI tests (Playwright)
scripts/pod_down.sh        # stop the pod
```

Server checks: `cargo fmt --check`, `cargo clippy -- -D warnings` and `cargo test` in `server/`.
Client checks: `npm run lint` and `npm run build` in `client/`.

## License

[MIT](LICENSE)
