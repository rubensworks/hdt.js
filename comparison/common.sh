# Configuration and functions of the scripts, which source this file.
# Paths can be set with environment variables, such as to use tools that are already built.
dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
WORK=${WORK:-$dir/work}
TOOLS=${TOOLS:-$WORK/tools}
HDT_CPP=${HDT_CPP:-$TOOLS/hdt-cpp}                # Built source tree of hdt-cpp
HDT_JAVA_LIB=${HDT_JAVA_LIB:-$TOOLS/hdt-java/lib}  # Jars of hdt-java and its dependencies
QENDPOINT_LIB=${QENDPOINT_LIB:-$TOOLS/qendpoint/lib}
RUST_HDT=${RUST_HDT:-$TOOLS/rust/bin/hdt}          # CLI of the hdt crate
WATDIV=${WATDIV:-$TOOLS/watdiv}                    # Built source tree of the WatDiv generator
RUNNERS=${RUNNERS:-$TOOLS/runners}                 # Compiled runners
NT_DIR=${NT_DIR:-$WORK/data}                       # watdiv<scale>.nt
HDT_DIR=${HDT_DIR:-$WORK/data}                     # watdiv<scale>/dataset.hdt and its index
PATTERN_DIR=${PATTERN_DIR:-$WORK/patterns}         # pat-watdiv<scale>.tsv
RESULTS=${RESULTS:-$WORK/results}
NODE=${NODE:-node}
HDT_JS=$(cd "$dir/.." && pwd)
CPP=(env "LD_LIBRARY_PATH=$HDT_CPP/libhdt/.libs:$HDT_CPP/libcds/.libs")
CPP_TOOLS=$HDT_CPP/libhdt/tools/.libs
# Options of the environment would change how measured JVMs run
JAVA=(env -u _JAVA_OPTIONS -u JAVA_TOOL_OPTIONS java "-Dlogback.configurationFile=$dir/runners/java/logback.xml"
  "-Djava.io.tmpdir=$WORK/tmp")
export TMPDIR=$WORK/tmp
mkdir -p "$WORK/tmp"
IMPLEMENTATIONS=(hdt.js hdt-cpp hdt-java qendpoint rust rust-cache)

# Sets cmd to the command of the runner of an implementation.
runner() {
  case $1 in
    hdt.js) cmd=("$NODE" "$dir/runners/tp.js");;
    hdt-cpp) cmd=("${CPP[@]}" "$RUNNERS/tp-cpp");;
    hdt-java) cmd=("${JAVA[@]}" -cp "$RUNNERS/java-rdfhdt:$HDT_JAVA_LIB/*" Tp);;
    qendpoint) cmd=("${JAVA[@]}" -cp "$RUNNERS/java-qendpoint:$QENDPOINT_LIB/*" Tp);;
    rust) cmd=("$RUNNERS/tp-rust");;
    rust-cache) cmd=("$RUNNERS/tp-rust-cache");;
    *) echo "Unknown implementation $1" >&2; exit 1;;
  esac
}

# Rotates an array by the given offset, so that the order of implementations differs per rep.
rotate() { # offset items...
  local offset=$1; shift
  local items=("$@") i
  for ((i = 0; i < ${#items[@]}; i++)); do
    printf '%s\n' "${items[$(( (i + offset) % ${#items[@]} ))]}"
  done
}

# Runs a command in its own session under GNU time, with its output and errors in the given files.
# A watchdog kills the session above MAX_RSS_KB of RSS or below MIN_FREE_KB of free disk.
# Prints the exit status (or killed-rss or killed-disk), wall time, user and system CPU seconds, and peak RSS in KiB.
measure() { # out err command...
  local out=$1 err=$2; shift 2
  local time=$WORK/tmp/time.$$ killed=$WORK/tmp/killed.$$
  rm -f "$time" "$killed"
  local start=$EPOCHREALTIME
  setsid /usr/bin/time -f '%U\t%S\t%M' -o "$time" "$@" > "$out" 2> "$err" &
  local pid=$!
  (
    while kill -0 $pid 2> /dev/null; do
      if [ "$(ps -o rss= -s $pid | awk '{s += $1} END {print s + 0}')" -gt "${MAX_RSS_KB:-13500000}" ]; then
        echo rss > "$killed"; kill -9 -- -$pid 2> /dev/null
      fi
      if [ "$(df --output=avail -k "$WORK" | tail -1)" -lt "${MIN_FREE_KB:-700000}" ]; then
        echo disk > "$killed"; kill -9 -- -$pid 2> /dev/null
      fi
      sleep 0.25
    done
  ) &
  local watchdog=$! code=0
  wait $pid || code=$?
  local end=$EPOCHREALTIME
  kill $watchdog 2> /dev/null
  wait $watchdog 2> /dev/null || true
  [ -s "$killed" ] && code=killed-$(cat "$killed")
  printf '%s\t%s\t%s\n' "$code" "$(awk -v a="$start" -v b="$end" 'BEGIN {printf "%.3f", b - a}')" \
    "$(tail -1 "$time" 2> /dev/null)"
}
