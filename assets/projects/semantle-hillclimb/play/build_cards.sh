#!/bin/sh
set -eu
cd "$(dirname "$0")"
zig cc -target wasm32-freestanding -O3 -ffp-contract=off -nostdlib \
  -Wl,--no-entry -Wl,--strip-all \
  -Wl,--export=input_vectors -Wl,--export=input_degree -Wl,--export=input_graph \
  -Wl,--export=input_starts -Wl,--export=output_trace -Wl,--export=output_human \
  -Wl,--export=init -Wl,--export=new_game -Wl,--export=human_guess -Wl,--export=solve \
  -Wl,--export=get_similarity -Wl,--export=get_proximity -Wl,--export=association_bin \
  cards.c -o cards.wasm
