#!/bin/bash
# Generates WatDiv datasets, their HDT files and indexes with hdt-cpp, and triple patterns.
# Usage: ./data.sh <scale>...   (such as 1 10 100 300 1000)
# Writes $NT_DIR/watdiv<scale>.nt, $HDT_DIR/watdiv<scale>/dataset.hdt with its index, and $PATTERN_DIR/pat-watdiv<scale>.tsv.
# Set KEEP_NT=0 to delete the N-Triples once the HDT file exists, such as for scale 1000 (about 16 GB).
# WatDiv seeds its generator with the clock, so each generated dataset differs slightly.
set -euo pipefail
. "$(dirname "$0")/common.sh"
mkdir -p "$NT_DIR" "$PATTERN_DIR"
for scale in "$@"; do
  ds=watdiv$scale nt=$NT_DIR/watdiv$scale.nt out=$HDT_DIR/watdiv$scale
  mkdir -p "$out"
  # The generator reads its files relative to its directory
  [ -s "$nt" ] || (cd "$WATDIV/bin/Release" && ./watdiv -d ../../model/wsdbm-data-model.txt "$scale") > "$nt"
  "${CPP[@]}" "$CPP_TOOLS/rdf2hdt" "$nt" "$out/dataset.hdt"
  # Searching generates the index and writes it next to the file
  "${CPP[@]}" "$CPP_TOOLS/hdtSearch" -q 'urn:none ? ?' "$out/dataset.hdt" > /dev/null 2>&1
  # Patterns of the triples as hdt-cpp writes them, which all implementations can look up
  "${CPP[@]}" "$CPP_TOOLS/hdt2rdf" "$out/dataset.hdt" - | "$NODE" "$dir/patterns.js" - 200 "$PATTERN_DIR/pat-$ds.tsv"
  [ "${KEEP_NT:-1}" = 1 ] || rm "$nt"
done
