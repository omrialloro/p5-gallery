# Art Market in Motion

Interactive Hebrew art-data gallery with one large artist view, previous/next artist navigation, and adjacent artist and selected-work statistics.

Open `index.html` in a browser. It includes the styles, interaction runtime, and dataset needed to run outside Codex.

The dataset contains 1,028 distinct artwork records across nine artists. Original values and source lineage are retained. The animated paintings are artistic interpretations; quantitative views expose the recorded purchase price, sale price, reported multiplier, and holding period. The influence network is conceptual rather than a measured causal model.

Editable sources are in `src/`. Run `node src/build-art-explorer.cjs` to rebuild the inline visualization fragments. The standalone `index.html` is an exported snapshot of the current single-artist layout.
