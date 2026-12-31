#!/bin/bash
# Times the triple patterns of a dataset with each implementation, on the same HDT file and index,
# in an order that rotates per rep, so that drift of the speed of the machine favors none.
# Usage: ./lookups.sh <rep> <dataset>...   (such as ./lookups.sh 1 watdiv100 watdiv300)
# MODES (default: ids strings bindings) and IMPLS (default: all) select the runs; bindings is only for hdt.js.
# Writes $RESULTS/lookups/<mode>-<implementation>-<dataset>-r<rep>.jsonl, and a row per run to $RESULTS/lookups.tsv:
# mode, implementation, dataset, rep, exit status, wall time, user and system CPU seconds, peak RSS in KiB.
set -euo pipefail
. "$(dirname "$0")/common.sh"
rep=$1; shift
mkdir -p "$RESULTS/lookups"
for ds in "$@"; do
  f=$HDT_DIR/$ds/dataset.hdt
  for mode in ${MODES:-ids strings bindings}; do
    impls=(${IMPLS:-${IMPLEMENTATIONS[*]}})
    [ "$mode" = bindings ] && impls=(hdt.js)
    # The cache file of the Rust cache build, which it writes when it opens a file without one
    if [[ " ${impls[*]} " = *" rust-cache "* ]] && [ ! -s "$f.index.v1-rust-cache" ]; then
      "$RUNNERS/tp-rust-cache" ids "$f" /dev/null 0 > /dev/null
    fi
    # Files are in the cache of the OS for all
    cat "$f"* > /dev/null
    for impl in $(rotate $(( (rep - 1) * 2 )) "${impls[@]}"); do
      runner "$impl"
      out=$RESULTS/lookups/$mode-$impl-$ds-r$rep
      row=$(measure "$out.jsonl" "$out.err" "${cmd[@]}" "$mode" "$f" "$PATTERN_DIR/pat-$ds.tsv" "${PASSES:-3}")
      printf '%s\t%s\t%s\t%s\t%s\n' "$mode" "$impl" "$ds" "$rep" "$row" | tee -a "$RESULTS/lookups.tsv"
    done
  done
done
