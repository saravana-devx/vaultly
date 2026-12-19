# syntax=docker/dockerfile:1.7
# Postgres 16 with the pgvector extension, for the docs assistant (internal/ai).
# Built on postgres:16-alpine, not on the Debian-based pgvector/pgvector image: an existing data volume
# stays valid. Moving it between Alpine and Debian changes text sort order and breaks text indexes.

FROM postgres:16-alpine AS build
ARG PGVECTOR_VERSION=v0.8.7
RUN apk add --no-cache build-base git
RUN git clone --depth 1 --branch ${PGVECTOR_VERSION} https://github.com/pgvector/pgvector.git /src
WORKDIR /src
# OPTFLAGS="": no CPU-specific code, so the image runs on any machine. No LLVM: JIT is not needed here.
RUN make OPTFLAGS="" with_llvm=no && make install with_llvm=no DESTDIR=/out

FROM postgres:16-alpine
COPY --from=build /out/usr/local/ /usr/local/
