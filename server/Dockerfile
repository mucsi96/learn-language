# Keep the Rust version in step with server/rust-toolchain.toml.
FROM docker.io/library/rust:1.99.1-bookworm AS build
WORKDIR /src
# The dependencies in a layer of their own, built with an empty crate, so a change to the
# server's code reuses them.
COPY Cargo.toml Cargo.lock rust-toolchain.toml ./
RUN mkdir src \
  && echo 'fn main() {}' > src/main.rs \
  && touch src/lib.rs \
  && cargo build --release --locked \
  && rm -r src
COPY . .
# Cargo compares modification times: the real sources must be newer than the empty crate's build.
RUN touch src/main.rs src/lib.rs && cargo build --release --locked

FROM gcr.io/distroless/cc-debian12:nonroot
LABEL org.opencontainers.image.source="https://github.com/mucsi96/learn-language"
LABEL org.opencontainers.image.licenses="MIT"
WORKDIR /app
COPY --from=build /src/target/release/learn-language-server /app/learn-language-server
EXPOSE 8080
USER 65532:65532
ENTRYPOINT ["/app/learn-language-server"]
