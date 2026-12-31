#!/usr/bin/env bash
# Content parity: Next.js master vs Rust port.
# Usage: tests/parity/run.sh <directory containing a checkout of master>
set -euo pipefail
MASTER_DIR="${1:?master checkout dir}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
ESBUILD="${ESBUILD:-esbuild}"
OUT="$(mktemp -d)"
"$ESBUILD" "$HERE/export_master.mjs" --bundle --platform=node --format=esm --outfile="$OUT/export.mjs" --log-level=error --alias:@="$MASTER_DIR/src" >/dev/null
node "$OUT/export.mjs" "$OUT"
mkdir -p "$OUT/rgen/src/bin"
cat > "$OUT/rgen/Cargo.toml" <<TOML
[package]
name = "rust_dump"
version = "0.1.0"
edition = "2021"
[dependencies]
kayamoto-shared = { path = "$ROOT/crates/shared" }
serde_json = "1"
TOML
cp "$HERE/rust_dump.rs" "$OUT/rgen/src/bin/rust_dump.rs"
(cd "$OUT/rgen" && cargo run -q --bin rust_dump > "$OUT/rust.json")
python3 "$HERE/compare.py" "$OUT/master.json" "$OUT/rust.json"
