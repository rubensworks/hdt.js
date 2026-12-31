#!/bin/bash
# Builds or downloads the pinned versions of the other implementations, the WatDiv generator and the runners.
# Usage: ./setup.sh [cpp] [java] [rust] [watdiv] [runners]   (default: all, in that order)
# Tools are written to $TOOLS, and tools that are already built elsewhere can be used by setting their paths instead,
# see common.sh.
set -euo pipefail
. "$(dirname "$0")/common.sh"
HDT_CPP_VERSION=v1.3.3
HDT_JAVA_VERSION=3.0.10
QENDPOINT_VERSION=2.5.4
RUST_HDT_VERSION=0.8.0
WATDIV_SHA256=fb8d930b74b3fbc8f948101bfaf658a90d2f74002f1fefda465c45ffd33a71d2
MAVEN_REPOSITORY=${MAVEN_REPOSITORY:-https://repo1.maven.org/maven2}
mkdir -p "$TOOLS"

# hdt-cpp with serd and zlib, as its Dockerfile builds it; recent compilers need <cstdint> included
setup_cpp() {
  rm -rf "${TOOLS:?}/hdt-cpp"
  git clone -q --depth 1 --branch $HDT_CPP_VERSION https://github.com/rdfhdt/hdt-cpp "$TOOLS/hdt-cpp"
  (cd "$TOOLS/hdt-cpp" && ./autogen.sh && ./configure && make -j"$(nproc)" CXXFLAGS='-g -O2 -std=c++11 -include cstdint') \
    > "$TOOLS/hdt-cpp.log" 2>&1
}

# A Maven artifact and its dependencies, as jars in <dir>/lib
jars() { # dir group:artifact:version
  local target=$1 group artifact version
  IFS=: read -r group artifact version <<< "$2"
  rm -rf "${target:?}" && mkdir -p "$target"
  cat > "$target/pom.xml" << POM
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>comparison</groupId><artifactId>$artifact-jars</artifactId><version>1</version>
  <repositories><repository><id>central</id><url>$MAVEN_REPOSITORY</url></repository></repositories>
  <pluginRepositories><pluginRepository><id>central</id><url>$MAVEN_REPOSITORY</url></pluginRepository></pluginRepositories>
  <dependencies><dependency><groupId>$group</groupId><artifactId>$artifact</artifactId><version>$version</version></dependency></dependencies>
</project>
POM
  mvn -B -q -f "$target/pom.xml" "-Dmaven.repo.local=$TOOLS/m2" dependency:copy-dependencies \
    "-DoutputDirectory=$target/lib"
}

setup_java() {
  jars "$TOOLS/hdt-java" org.rdfhdt:hdt-java-cli:$HDT_JAVA_VERSION
  jars "$TOOLS/qendpoint" com.the-qa-company:qendpoint-core:$QENDPOINT_VERSION
  rm -rf "${TOOLS:?}/m2"
}

# The CLI of the hdt crate, which creates HDT files
setup_rust() {
  cargo install -q hdt --version "=$RUST_HDT_VERSION" --features cli --root "$TOOLS/rust"
}

# WatDiv v0.6, as the comunica/watdiv Docker image builds it, which needs Boost and /usr/share/dict/words
setup_watdiv() {
  local tar=$TOOLS/watdiv_v06.tar
  curl -fsSL -o "$tar" https://dsg.uwaterloo.ca/watdiv/watdiv_v06.tar
  echo "$WATDIV_SHA256  $tar" | sha256sum -c --quiet
  rm -rf "${TOOLS:?}/watdiv" && mkdir -p "$TOOLS/watdiv"
  tar -xf "$tar" -C "$TOOLS/watdiv" --strip-components 1 --no-same-owner && rm "$tar"
  make -C "$TOOLS/watdiv" release BOOST_HOME="${BOOST_HOME:-/usr}" > "$TOOLS/watdiv.log" 2>&1
}

setup_runners() {
  mkdir -p "$RUNNERS"
  g++ -O2 -std=c++11 -I"$HDT_CPP/libhdt/include" -o "$RUNNERS/tp-cpp" "$dir/runners/tp.cpp" \
    -L"$HDT_CPP/libhdt/.libs" -lhdt
  local out=$RUNNERS/java-rdfhdt
  rm -rf "${out:?}" && mkdir -p "$out"
  javac -d "$out" -cp "$HDT_JAVA_LIB/*" "$dir/runners/java/Tp.java"
  out=$RUNNERS/java-qendpoint
  rm -rf "${out:?}" && mkdir -p "$out"
  # The same API as hdt-java, in another package
  sed 's/org\.rdfhdt\.hdt\./com.the_qa_company.qendpoint.core./g' "$dir/runners/java/Tp.java" > "$out/Tp.java"
  javac -d "$out" -cp "$QENDPOINT_LIB/*" "$out/Tp.java"
  local target=$WORK/tmp/rust-target
  (cd "$dir/runners/rust" && CARGO_TARGET_DIR=$target cargo build -q --release --locked &&
    cp "$target/release/tp" "$RUNNERS/tp-rust" &&
    CARGO_TARGET_DIR=$target cargo build -q --release --locked --features cache &&
    cp "$target/release/tp" "$RUNNERS/tp-rust-cache")
  rm -rf "${target:?}"
}

for step in "${@:-cpp java rust watdiv runners}"; do
  for s in $step; do
    echo "Setting up $s"
    "setup_$s"
  done
done
