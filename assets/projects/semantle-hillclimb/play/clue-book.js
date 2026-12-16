/* Browser port of Pong's semantle/clue_book.py NeighborBook.
   Go from warmest guessed card to coldest, preserving printed edge order.
   All scores are public word-to-word associations; there is no target input. */
const ClueBook = (() => {
  function alignment(word, order, association, countConflicts) {
    const scores = [], reversals = [], levels = new Uint32Array(42);
    let conflicts = 0, minimum = Infinity;
    for (const guessed of order) {
      const bin = association(word, guessed), reversed = bin > minimum;
      scores.push(bin * 5);
      reversals.push(reversed);
      minimum = Math.min(minimum, bin);
      if (countConflicts) {
        // Count every earlier, lower score (strictly; ties still fit).
        const k = bin + 21;
        for (let j = k - 1; j > 0; j -= j & -j) conflicts += levels[j];
        for (let j = k; j < levels.length; j += j & -j) levels[j]++;
      }
    }
    return {word, scores, reversals, conflicts};
  }
  function build(order, card, focus, mode, association, limit = 8) {
    if (mode === 'annotated') {
      return {rows: order.includes(focus) ? card(focus).map(word => alignment(word, order, association, true)) : []};
    }
    const guessed = new Set(order), parents = new Map(), bridgeParents = new Map();
    for (const [pos, parent] of order.entries()) {
      const considerBridge = pos < 12 || bridgeParents.size === 0;
      for (const word of card(parent)) {
        if (guessed.has(word)) continue;
        if (!parents.has(word)) parents.set(word, parent);
        if (considerBridge && !bridgeParents.has(word)) bridgeParents.set(word, parent);
      }
    }
    let remaining = 0;
    const rows = [];
    for (const [word, parent] of parents) {
      let previous = Infinity, fit = true;
      const scores = [];
      for (const g of order) {
        const bin = association(word, g);
        if (bin > previous) { fit = false; break; }
        previous = bin;
        if (rows.length < limit) scores.push(bin * 5);
      }
      if (fit) {
        remaining++;
        if (rows.length < limit) rows.push({word, parent, scores});
      }
    }
    let bridge = null;
    if (!remaining) {
      for (const [word, parent] of bridgeParents) {
        const row = alignment(word, order, association, true);
        if (!bridge || row.conflicts < bridge.conflicts)
          bridge = {...row, parent, tested: bridgeParents.size};
      }
    }
    return {rows, remaining, frontier: parents.size, bridge};
  }
  return {build};
})();
