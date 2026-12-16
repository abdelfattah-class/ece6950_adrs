---
title: "Semantle Hillclimbing"
team: ["Ben Landrum"]
tagline: "Can an agent discover a word-guessing strategy a human could actually use?"
thumbnail: assets/projects/semantle-hillclimb/thumbnail.svg
# Add the final report and presentation video once confirmed.
---

Semantle is a game where you try to guess a secret word, and see your guesses' cosine similarity within the word2vec google news 300 dim word embeddings. This is quite similar in principle to the query model used by most practical approaches for approximate nearest neighbor search, an important primitive for information retrieval, and both Semantle players and vector search algorithms are trying to minimize the number of queries to a distance oracle. We have access to a large corpus of human-played Semantle games, which gives us a sense for how well humans play Semantle. We would like to achieve superhuman performance using techniques that are realistic for a human player, and ideally mirror the strategies humans use to play Semantle.

The goal of this project is primarily using an AlphaEvolve-style system ([AdaEvolve](https://arxiv.org/abs/2602.20133)) to find better algorithms for indexing word embeddings in a Semantle-like setting. The code being iterated on consists of a `build(build_oracle, vocabulary) -> Index` which produces an `Index` object, and the `Index` object itself, which implements a `query(self, query_oracle) -> str` method which plays an entire game until it reaches the secret. The build oracle exposes distances between words in the vocabulary, as it stands to reason that giving the indexing function direct access to the vectors has no sensible relationship to how a person conceptualizes relationships between concepts.

Contrary to this seemingly reasonable assumption, many of the earliest versions of this experiment led to implementations which revolved around reconstructing the vectors using the distance oracle. Because we allowed significant time for indexing (a human player spends their whole life building a model of the world), and scored the evaluation using only the number of guesses made, using reconstructed vectors to project every possible guess's promise worked too well. In the extreme, it allows the learned approach to finish every game in the 2 guesses needed to get an exact distance from a landmark to the secret, and submit the word which matches that distance. This is obviously nothing like how a human would play Semantle.

To address this uninteresting failure mode and try to reflect the misalignment between a human player's actual model of the world and the model implicit in the word embedding, we indexed on the word2vec embeddings while evaluating indexes on query time distances from 5 different word embeddings. This is meant to approximate a much more expensive to evaluate inverse setup where multiple embeddings are used for indexing and all evaluated on the same word2vec vectors. The evolved approaches from this setting were fuzzy variants of the "project the quality of every possible guess" strategy. Distances to a set of selected landmarks were stored for every word at index time, and a bayesian model was used to score every word before each guess. Further adaptations to the harness meant to make this approach less attractive, including exposing coarser distances, exposing only the ranking of guesses in place of any explicit distances, and adding strict limits on index size and indexing time.

Most of the effort expended in this project has gone into developing a harness for the problem that is difficult to reward hack in ways that don't produce any interesting insight about Semantle play. The root of the problem is that a human player is expected to understand the geometry of the embedding space implicitly because it somewhat mirrors the way they think about the relationships between concepts, which is difficult to reproduce.

This led to the idea of producing indices which enhance a player or simple query procedure in a way that still feels like plausible unassisted human play. This initially took the form of using best-first search on a search graph, where every word has a set of neighbors chosen to make this style of traversal efficient. This feels natural when playing because it resembles asking "what should I guess if I know \[word\] is good?". This led to evolved solutions which scored worse than the mysterious bayesian approaches, but were vastly more interpretable and aligned with human intuition.

These can be explored in the interactive demo, which includes graph-based indexes from general purpose search graph construction algorithms (Vamana), AdaEvolve, and Codex. They also include a rank-based approach which can be used to prioritize better out-neighbors of guessed points or simply choose globally optimal guesses.

![Distribution of Semantle guess counts for humans and solvers on Word2Vec and across five embeddings]({{ '/assets/projects/semantle-hillclimb/experiment-figure.png' | relative_url }})

## Play the interactive demo

Compare the two-pass Vamana graph, the Fixed opportunistic · 60s winner, and Trail cards. Make your own guesses and use the word cards or linked clue book to explore each graph. The bot counts show how many guesses each graph took on the same secret word. The demo uses compressed vectors, so its scores and ranks may differ slightly from the full-precision experiments.

{% assign demo_root = '/assets/projects/semantle-hillclimb/play/' %}
{% assign demo_files = 'index.html,cards-worker.js,clue-book.js,cards.wasm,data/vocab.bin.gz,data/vectors.bin.gz,data/vamana.cards.gz,data/opportunistic.cards.gz,data/trail.cards.gz' | split: ',' %}
{% assign demo_ready = true %}
{% for file in demo_files %}
  {% assign asset_path = demo_root | append: file %}
  {% assign static_asset = site.static_files | where: 'path', asset_path | first %}
  {% unless static_asset %}{% assign demo_ready = false %}{% endunless %}
{% endfor %}
{% if demo_ready %}
[Open the demo in its own page]({{ '/assets/projects/semantle-hillclimb/play/index.html' | relative_url }})

<iframe src="{{ '/assets/projects/semantle-hillclimb/play/index.html' | relative_url }}"
        title="Playable Semantle Hillclimbing demo" loading="lazy"
        style="display:block;width:100%;height:820px;max-height:90vh;min-height:480px;border:1px solid #dee2e6;border-radius:6px;">
</iframe>
{% else %}
The playable demo requires the word-vector and graph assets, which are not included in this build.
{% endif %}
