#!/bin/bash
# Creates and indexes the HDT file of a dataset with each implementation and configuration,
# in an order that rotates per rep, and checks that all files have the same triples.
# Usage: ./create.sh <rep> <dataset>...   (such as ./create.sh 1 watdiv1 watdiv10)
# CONFIGS selects configurations (default: all). Appends rows to $RESULTS/create.tsv: configuration, dataset, phase
# (create or index), rep, exit status, wall time, user and system CPU seconds, peak RSS in KiB, and file size.
# Rep 1, or VERIFY=1, appends to $RESULTS/verify.tsv: configuration, dataset, triples and an MD5 hash of the triples,
# as hdt-cpp dumps them in the order of the file. Files are deleted once measured.
set -euo pipefail
. "$(dirname "$0")/common.sh"
rep=$1; shift
configs=(${CONFIGS:-hdt.js hdt.js-1-thread hdt-cpp hdt-java hdt-java-canonical qendpoint qendpoint-canonical
  qendpoint-disk rust})
JAVA_RDF2HDT=(-rdftype ntriples -base http://example.org/ -quiet)
mkdir -p "$RESULTS/create"
for ds in "$@"; do
  in=$NT_DIR/$ds.nt
  for config in $(rotate $(( (rep - 1) * 4 )) "${configs[@]}"); do
    out=$WORK/create/$config-$ds
    rm -rf "${out:?}" && mkdir -p "$out"
    f=$out/dataset.hdt
    cat "$in" > /dev/null
    case $config in
      hdt.js) create=("$NODE" "$HDT_JS/bin/hdt-js.js" create "$in" -o "$f");;
      hdt.js-1-thread) create=("$NODE" "$HDT_JS/bin/hdt-js.js" create "$in" -o "$f" --threads 1);;
      hdt-cpp) create=("${CPP[@]}" "$CPP_TOOLS/rdf2hdt" "$in" "$f");;
      hdt-java*) create=("${JAVA[@]}" -cp "$HDT_JAVA_LIB/*" org.rdfhdt.hdt.tools.RDF2HDT "${JAVA_RDF2HDT[@]}");;
      qendpoint*) create=("${JAVA[@]}" -cp "$QENDPOINT_LIB/*" com.the_qa_company.qendpoint.core.tools.RDF2HDT
        "${JAVA_RDF2HDT[@]}");;
      rust) create=("$RUST_HDT" convert "$in" "$f");;
    esac
    case $config in
      *-canonical) create+=(-canonicalntfile "$in" "$f");;
      qendpoint-disk) create+=(-canonicalntfile -disk -disklocation "$out/work" "$in" "$f");;
      hdt-java|qendpoint) create+=("$in" "$f");;
    esac
    # The index as each implementation writes it next to the file: the Rust crate only writes its cache
    case $config in
      hdt.js*) index=("$NODE" "$HDT_JS/bin/hdt-js.js" index "$f");;
      hdt-cpp) index=("${CPP[@]}" "$CPP_TOOLS/hdtSearch" -q 'urn:none ? ?' "$f");;
      hdt-java*) runner hdt-java; index=("${cmd[@]}" ids "$f" /dev/null 0);;
      qendpoint*) runner qendpoint; index=("${cmd[@]}" ids "$f" /dev/null 0);;
      rust) index=("$RUNNERS/tp-rust-cache" ids "$f" /dev/null 0);;
    esac
    for phase in create index; do
      declare -n command=$phase
      row=$(measure "$RESULTS/create/$config-$ds-$phase-r$rep.log" "$RESULTS/create/$config-$ds-$phase-r$rep.err" \
        "${command[@]}")
      file=$f
      if [ $phase = index ]; then file=$(ls "$f".index* 2> /dev/null | head -1 || true); fi
      size=$(stat -c %s "$file" 2> /dev/null || echo)
      printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$config" "$ds" "$phase" "$rep" "$row" "$size" | tee -a "$RESULTS/create.tsv"
      # No index without a file
      [ "${row%%$'\t'*}" = 0 ] || break
    done
    if [ -s "$f" ] && { [ "$rep" = 1 ] || [ "${VERIFY:-0}" = 1 ]; }; then
      sums=$("${CPP[@]}" "$CPP_TOOLS/hdt2rdf" "$f" - 2> /dev/null | tee >(md5sum | cut -c1-32 > "$out/md5") | wc -l)
      sleep 1
      printf '%s\t%s\t%s\t%s\n' "$config" "$ds" "$sums" "$(cat "$out/md5")" | tee -a "$RESULTS/verify.tsv"
    fi
    rm -rf "${out:?}"
  done
done
