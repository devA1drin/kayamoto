#!/usr/bin/env bash
# Release build of the Leptos CSR/WASM frontend into dist/, then wasm-opt -Oz.
# Usage: scripts/build-rust.sh   (needs trunk and binaryen >= 116 on PATH or WASM_OPT=/path/to/wasm-opt)
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; [ -f .env.local ] && . ./.env.local; set +a
(cd crates/app && trunk build --release)
WASM_OPT="${WASM_OPT:-$(command -v wasm-opt || true)}"
if [ -z "$WASM_OPT" ]; then echo "wasm-opt not found; set WASM_OPT" >&2; exit 1; fi
for f in dist/*_bg.wasm; do
  before=$(stat -c %s "$f")
  "$WASM_OPT" -Oz --strip-debug --strip-producers --enable-bulk-memory --enable-nontrapping-float-to-int --enable-sign-ext --enable-mutable-globals --enable-reference-types --enable-multivalue "$f" -o "$f.opt"
  mv "$f.opt" "$f"
  echo "wasm-opt -Oz: $f $before -> $(stat -c %s "$f") bytes"
done
