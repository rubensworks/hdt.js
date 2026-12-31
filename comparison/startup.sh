#!/bin/bash
# Opens the HDT file of a dataset with each implementation and exits, in an order that rotates per rep.
# Usage: ./startup.sh <rep> <dataset>...
# Writes $RESULTS/startup/<implementation>-<dataset>-r<rep>.jsonl, with the time to open the file and the RSS after it,
# and a row per run to $RESULTS/startup.tsv: implementation, dataset, rep, exit status, wall time,
# user and system CPU seconds, and peak RSS in KiB of the whole process, including the start of Node.js or the JVM.
set -euo pipefail
. "$(dirname "$0")/common.sh"
rep=$1; shift
mkdir -p "$RESULTS/startup"
for ds in "$@"; do
  f=$HDT_DIR/$ds/dataset.hdt
  impls=(${IMPLS:-${IMPLEMENTATIONS[*]}})
  if [[ " ${impls[*]} " = *" rust-cache "* ]] && [ ! -s "$f.index.v1-rust-cache" ]; then
    "$RUNNERS/tp-rust-cache" ids "$f" /dev/null 0 > /dev/null
  fi
  cat "$f"* > /dev/null
  for impl in $(rotate $(( (rep - 1) * 2 )) "${impls[@]}"); do
    runner "$impl"
    out=$RESULTS/startup/$impl-$ds-r$rep
    row=$(measure "$out.jsonl" "$out.err" "${cmd[@]}" ids "$f" /dev/null 0)
    printf '%s\t%s\t%s\t%s\n' "$impl" "$ds" "$rep" "$row" | tee -a "$RESULTS/startup.tsv"
  done
done
