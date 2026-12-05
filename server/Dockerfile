# Stage 1: Maven distribution, copied into the native build stage below.
# The GraalVM image ships a JDK but no build tool, and Maven is pure Java, so
# copying it in is cheaper and more predictable than installing it there.
FROM docker.io/library/maven:3-eclipse-temurin-26-alpine AS maven

# Stage 2: Compile the application into a native executable.
# The toolchain is JDK 25 while the project's language level stays at 21: the
# compiler targets 21 via java.version, and 25 is simply the JDK the current
# Liberica NIK release ships.
# Keep native compiler upgrades explicit and independently verifiable.
FROM docker.io/bellsoft/liberica-native-image-kit-container:jdk-25-nik-25.0.5.0.3-musl@sha256:cc27c2427a0f74ac70c0a0890cf303f98c73c7588ab93131a59630ece6747f51 AS build

COPY --from=maven /usr/share/maven /usr/share/maven
ENV PATH="/usr/share/maven/bin:${PATH}"
ENV MAVEN_OPTS="-Xmx512m"

# The Spring profile is resolved during AOT processing and baked into the
# executable, so an image serves exactly one profile. Build one image per
# profile: `test` for the e2e pod, `prod` for the published image.
ARG SPRING_PROFILE=prod

WORKDIR /workspace

# Copy POM and download dependencies (cached separately from source)
COPY pom.xml ./
RUN mvn dependency:go-offline -B -Dorg.slf4j.simpleLogger.log.org.apache.maven.cli.transfer.Slf4jMavenTransferListener=warn

# Copy source code and compile the native executable. The JVM tests run first:
# NativeHintsTest is what catches a scanned package that an SDK upgrade
# renamed, and it is worth its few seconds here rather than forty minutes
# later as a native image that fails at its first call to that SDK.
COPY native-image.security ./
COPY src ./src
RUN mvn -Pnative native:compile -B \
    -Dapp.profile=${SPRING_PROFILE} \
    -Dorg.slf4j.simpleLogger.log.org.apache.maven.cli.transfer.Slf4jMavenTransferListener=warn

# Stage 3: Runtime image
FROM docker.io/library/alpine:3.24
LABEL org.opencontainers.image.source="https://github.com/mucsi96/learn-language"

VOLUME /tmp

# curl is used for health checks and ffmpeg by the audio and image services.
# The executable is linked against musl and zlib, both of which Alpine
# provides - but no JRE, which is the point. PDF rendering and photo
# preprocessing go through Java2D, whose native half (libawt, libfontmanager,
# libjavajpeg, ...) the native-image builder copies next to the executable;
# those libraries in turn need freetype and fontconfig from the system.
RUN apk add --no-cache curl ffmpeg zlib freetype fontconfig

COPY --from=build /workspace/target/learnlanguage /workspace/target/*.so /app/

# There is no JDK in this image, so java.home is unset, and the Azure SDK's JDK
# HTTP client builder dereferences it to read <java.home>/conf/net.properties.
# Point it at an empty file: the JDK ships that property empty by default too,
# and the header allow-list below is what actually matters. TLS is unaffected
# by the missing JDK: the native image carries the build JDK's CA trust
# anchors in its image heap, it does not read <java.home>/lib/security at
# runtime.
RUN mkdir -p /app/conf && : > /app/conf/net.properties

# An absolute heap cap rather than the percentage of physical memory the default
# uses: the executable's own footprint before any heap is allocated is a
# constant, so the headroom the container needs is one too. 512Mi of heap fits
# the 1Gi limit in scripts/deploy.sh alongside it - keep the two in step. It is
# larger than a plain CRUD service needs because rendering a PDF page at 2x and
# preprocessing photos hold whole images on the heap. The Azure SDK sets
# Content-Length explicitly on the JDK HTTP client, which the client rejects
# unless the header is allow-listed.
ENTRYPOINT ["/app/learnlanguage", \
    "-XX:MaxHeapSize=512m", \
    "-Djava.home=/app", \
    "-Djdk.httpclient.allowRestrictedHeaders=content-length"]
