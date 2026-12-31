# Keep the Rust version in step with server/rust-toolchain.toml.
FROM docker.io/library/rust:1.99.1-bookworm AS build
# The Cargo profile: release, or e2e for a test image that compiles faster.
ARG PROFILE=release
WORKDIR /src
# The dependencies in a layer of their own, built with an empty crate, so a change to the
# server's code reuses them.
COPY Cargo.toml Cargo.lock rust-toolchain.toml ./
RUN mkdir src \
  && echo 'fn main() {}' > src/main.rs \
  && touch src/lib.rs \
  && cargo build --profile "$PROFILE" --locked \
  && rm -r src
COPY . .
# Cargo compares modification times: the real sources must be newer than the empty crate's build.
RUN touch src/main.rs src/lib.rs \
  && cargo build --profile "$PROFILE" --locked \
  && cp "target/$PROFILE/learn-language-server" /learn-language-server

FROM gcr.io/distroless/cc-debian12:nonroot
LABEL org.opencontainers.image.source="https://github.com/mucsi96/learn-language"
LABEL org.opencontainers.image.licenses="MIT"
WORKDIR /app
COPY --from=build /learn-language-server /app/learn-language-server
EXPOSE 8080
USER 65532:65532
ENTRYPOINT ["/app/learn-language-server"]
