# An image with the toolchains, hdt.js and the other implementations, for running the scripts of this directory.
#   docker build -f comparison/Dockerfile -t hdt-comparison .
#   docker run --rm -v "$PWD/comparison/work:/hdt.js/comparison/work" hdt-comparison ./data.sh 1
FROM node:24-trixie
RUN apt-get update && apt-get install -y --no-install-recommends \
    autoconf automake build-essential libboost-date-time-dev libboost-dev libserd-dev libtool maven \
    openjdk-21-jdk-headless pkg-config procps time wamerican zlib1g-dev \
  && rm -rf /var/lib/apt/lists/*
ENV RUSTUP_HOME=/opt/rustup CARGO_HOME=/opt/cargo PATH=/opt/cargo/bin:$PATH
RUN curl -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal --default-toolchain 1.97.0
WORKDIR /hdt.js
COPY . .
# Installing builds hdt.js, which the runners require
RUN yarn install --frozen-lockfile
# Tools are outside of work/, so that it can be mounted for data and results
ENV TOOLS=/opt/hdt-tools
RUN comparison/setup.sh
WORKDIR /hdt.js/comparison
