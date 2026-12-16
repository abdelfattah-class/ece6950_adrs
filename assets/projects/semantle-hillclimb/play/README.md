# Semantle cards demo for the course site

Use the course checkout’s standard `jekyll serve` preview and open
`http://localhost:4000/project-semantle-hillclimb.html`. The project embeds
the demo and links to the standalone page. The worker, WASM, and data fetches
are relative to the demo, so a GitHub Pages project base path works too.

The graphs are the frozen two-pass Vamana baseline, Fixed opportunistic ·
60s winner (iteration 215), and Pong’s Trail cards. They use the same
navigation rules and the same shared 6-bit vector oracle. Each retains its
own starts, ordered cards, and exact graph. The freestanding WASM runs in
a worker and does not load Python, NumPy, or off-site resources. Rebuild with
`sh build_cards.sh` using Zig. Vectors, vocabulary, and all three indexes load locally at startup to compute comparable clue-free bot counts. Human play shows similarity ×100, a Semantle-style proximity rank (answer 1000/1000; nearest non-answer 999/1000), and cold outside that list. These ranks preserve the answer’s top place and break exact cosine ties lexicographically; the bot still gets only relative order and breaks those ties by first guess.

Python is needed only for offline packing and comparison against the
benchmark. `pack_cards.py` takes trusted frozen CardIndex pickle files.
Never unpickle an untrusted file. The packer compares fixed-width IDs,
signed delta varints preserving edge order, and byte planes; gzip on byte
planes was smallest for both measured indexes. In spot checks, all 16
complete WASM traces matched the reference (8 targets per index). Floating
point reduction order can differ from NumPy on very close similarities, and
quantized vectors need not match full-precision feedback.

The course page only embeds the demo when all required files are present in
the Jekyll source. The runtime inputs are `data/vocab.bin.gz`,
`data/vectors.bin.gz`, and the `data/{vamana,opportunistic,trail}.cards.gz`
graphs. They are ready locally but excluded from Git until redistribution
of the compressed Google News model is confirmed. The original Word2Vec
project is at https://code.google.com/archive/p/word2vec/; the Gensim
catalog does not identify a separate license for this particular model.
A build without the payload shows a text notice, not a broken demo.
Once approved, include only those five data files, not the old solver,
the previous runtime, or private research files.

## Clue views

The card views port Pong’s `semantle/clue_book.py` and take their layout and wording
cues from `semantle/card_game.html`. **Annotated cards** keeps the current card’s
printed neighbor order and highlights reversed pairs; **Linked clue book**
collects compatible links from all guessed cards and suggests Pong’s
least-conflicting bridge when none fit. **Graph only** hides the clues.
Unlike Pong’s restricted linked experiment, the course demo preserves free
typing and previews across all three graphs. Previews do not add links or annotations until guessed. The clue book
does not change the bots. It uses the shared 6-bit vectors, so individual
rounded associations need not match Pong’s full-precision model.

Trail cards uses Pong’s cached graph for the original 34,808-word vocabulary
(fingerprint `8462aa6a…`, builder SHA-256 `1cf5cb4f…`), not the 45,295-word
historical default. All words are reachable from its eight starters. The
packed ordered adjacency lists add 782,314 bytes (764 KiB); its fixed
three-rule bot is the same one used for the other comparisons, without
clue-book assistance.
