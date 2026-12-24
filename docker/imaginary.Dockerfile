# Imaginary on a platform-native build. The upstream image is amd64-only, which
# hangs under Rosetta on Apple Silicon, so build it from source instead.
FROM golang:1.23-bookworm AS build
RUN apt-get update \
  && apt-get install -y --no-install-recommends libvips-dev pkg-config \
  && rm -rf /var/lib/apt/lists/*
RUN go install github.com/h2non/imaginary@v1.2.4

FROM debian:bookworm-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends libvips42 ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY --from=build /go/bin/imaginary /usr/local/bin/imaginary
EXPOSE 8088
ENTRYPOINT ["imaginary"]
