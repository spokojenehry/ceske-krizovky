/* Robustní generátor švédských křížovek.
   Každé heslo má vlastní nápovědní políčko; slova se kříží pouze ve shodném tokenu.
   CH je jeden herní token. Při nedosažení cíle automaticky snižuje počet slov. */
(() => {
  const norm = s => String(s ?? "").normalize("NFC").toLocaleUpperCase("cs-CZ").replace(/\s+/g, "");
  const tokenize = s => norm(s).match(/CH|./gu) || [];
  const shuffle = a => {
    const x = [...a];
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  };

  const LEVELS = {
    easy: { min: 10, max: 12, size: 15 },
    medium: { min: 13, max: 15, size: 19 },
    hard: { min: 16, max: 20, size: 23 }
  };

  class CrosswordGenerator {
    constructor({ rows = 21, cols = 21, targetEntries = 15, maxAttempts = 24 } = {}) {
      this.rows = rows;
      this.cols = cols;
      this.targetEntries = targetEntries;
      this.maxAttempts = maxAttempts;
    }

    blank(rows = this.rows, cols = this.cols) {
      return Array.from({ length: rows }, () => Array(cols).fill(null));
    }

    inside(r, c, rows = this.rows, cols = this.cols) {
      return r >= 0 && c >= 0 && r < rows && c < cols;
    }

    canPlace(board, tokens, r, c, direction, requireCross = true) {
      const rows = board.length, cols = board[0].length;
      if (!tokens.length || !["right", "down"].includes(direction)) return false;
      const dr = direction === "down" ? 1 : 0;
      const dc = direction === "right" ? 1 : 0;
      const clueRow = direction === "right" ? r : r - 1;
      const clueCol = direction === "right" ? c - 1 : c;
      if (!this.inside(clueRow, clueCol, rows, cols) || board[clueRow][clueCol]) return false;

      const before = [r - dr, c - dc];
      const after = [r + dr * tokens.length, c + dc * tokens.length];
      if (this.inside(...before, rows, cols) && board[before[0]][before[1]]) return false;
      if (this.inside(...after, rows, cols) && board[after[0]][after[1]]) return false;

      let crosses = 0;
      for (let i = 0; i < tokens.length; i++) {
        const y = r + dr * i, x = c + dc * i;
        if (!this.inside(y, x, rows, cols)) return false;
        const cell = board[y][x];
        if (cell) {
          if (cell.type !== "letter" || cell.token !== tokens[i]) return false;
          crosses++;
          continue;
        }
        const sideCells = direction === "right"
          ? [[y - 1, x], [y + 1, x]]
          : [[y, x - 1], [y, x + 1]];
        for (const [sr, sc] of sideCells) {
          if (this.inside(sr, sc, rows, cols) && board[sr][sc]) return false;
        }
      }
      return !requireCross || crosses > 0;
    }

    place(board, item, tokens, r, c, direction, id, requireCross = true) {
      if (!this.canPlace(board, tokens, r, c, direction, requireCross)) return null;
      const clueCell = direction === "right" ? [r, c - 1] : [r - 1, c];
      const cells = tokens.map((token, i) => [
        r + (direction === "down" ? i : 0),
        c + (direction === "right" ? i : 0)
      ]);
      board[clueCell[0]][clueCell[1]] = { type: "clue" };
      cells.forEach(([y, x], i) => {
        if (!board[y][x]) board[y][x] = { type: "letter", token: tokens[i] };
      });
      return {
        id, clue: item.clue, hint: item.hint || "", direction,
        clueCell, cells, answer: tokens, sourceId: item.id
      };
    }

    getOptions(board, entries, tokens) {
      const options = new Map();
      for (const existing of entries) {
        const direction = existing.direction === "right" ? "down" : "right";
        existing.cells.forEach(([er, ec], ei) => {
          const shared = existing.answer[ei];
          tokens.forEach((token, ti) => {
            if (token !== shared) return;
            const r = direction === "down" ? er - ti : er;
            const c = direction === "right" ? ec - ti : ec;
            if (!this.canPlace(board, tokens, r, c, direction, true)) return;
            const key = direction + ":" + r + ":" + c;
            if (!options.has(key)) {
              const crosses = tokens.reduce((sum, t, i) => {
                const y = r + (direction === "down" ? i : 0);
                const x = c + (direction === "right" ? i : 0);
                return sum + (board[y][x] ? 1 : 0);
              }, 0);
              options.set(key, { r, c, direction, crosses });
            }
          });
        });
      }
      return [...options.values()];
    }

    attempt(items, rows, cols) {
      const board = this.blank(rows, cols);
      const entries = [];
      const seed = items[0], seedTokens = tokenize(seed.answer);
      if (!seedTokens.length || seedTokens.length > cols - 2) return entries;
      const row = Math.floor(rows / 2);
      const col = Math.max(1, Math.floor((cols - seedTokens.length) / 2));
      const first = this.place(board, seed, seedTokens, row, col, "right", "gen-1", false);
      if (!first) return entries;
      entries.push(first);

      const remaining = shuffle(items.slice(1));
      while (remaining.length && entries.length < this.targetEntries) {
        const candidates = [];
        for (let i = 0; i < remaining.length; i++) {
          const item = remaining[i], tokens = tokenize(item.answer);
          if (tokens.length < 2 || tokens.length > Math.max(rows, cols) - 2) continue;
          const options = this.getOptions(board, entries, tokens);
          if (options.length) candidates.push({ index: i, item, tokens, options });
        }
        if (!candidates.length) break;

        // MRV: prioritize words with fewer legal placements; randomize ties for variety.
        candidates.sort((a, b) => a.options.length - b.options.length);
        const pool = candidates.filter(x => x.options.length === candidates[0].options.length);
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        chosen.options.sort((a, b) => b.crosses - a.crosses);
        const top = chosen.options.slice(0, Math.min(5, chosen.options.length));
        const option = top[Math.floor(Math.random() * top.length)];
        const entry = this.place(board, chosen.item, chosen.tokens, option.r, option.c, option.direction, "gen-" + (entries.length + 1));
        if (!entry) {
          remaining.splice(chosen.index, 1);
          continue;
        }
        entries.push(entry);
        remaining.splice(chosen.index, 1);
      }
      return entries;
    }

    validateGenerated(puzzle) {
      const occupied = new Map(), clues = new Set();
      for (const entry of puzzle.entries) {
        const clueKey = entry.clueCell.join(",");
        if (clues.has(clueKey) || occupied.has(clueKey)) throw new Error("Kolize nápovědního políčka.");
        clues.add(clueKey);
        if (entry.cells.length !== entry.answer.length) throw new Error("Nesouhlasí délka odpovědi a mřížky.");
        entry.cells.forEach(([r, c], i) => {
          const key = r + "," + c;
          if (clues.has(key)) throw new Error("Nápověda zasahuje do odpovědi.");
          if (occupied.has(key) && occupied.get(key) !== entry.answer[i]) throw new Error("Nesouhlasící písmena v průsečíku.");
          occupied.set(key, entry.answer[i]);
        });
      }
      return true;
    }

    buildPuzzle(entries, rows, cols, title, difficulty, requestedEntries) {
      const grid = Array.from({ length: rows }, () => Array(cols).fill("B"));
      entries.forEach(entry => {
        const [cr, cc] = entry.clueCell;
        grid[cr][cc] = "C";
        entry.cells.forEach(([r, c]) => { grid[r][c] = "L"; });
      });
      let minR = rows, minC = cols, maxR = 0, maxC = 0;
      grid.forEach((line, r) => line.forEach((v, c) => {
        if (v !== "B") {
          minR = Math.min(minR, r); minC = Math.min(minC, c);
          maxR = Math.max(maxR, r); maxC = Math.max(maxC, c);
        }
      }));
      const cells = grid.slice(minR, maxR + 1).map(line => line.slice(minC, maxC + 1));
      const shifted = entries.map(entry => ({
        ...entry,
        clueCell: [entry.clueCell[0] - minR, entry.clueCell[1] - minC],
        cells: entry.cells.map(([r, c]) => [r - minR, c - minC])
      }));
      const puzzle = {
        id: "generated-" + Date.now(), title,
        rows: cells.length, cols: cells[0].length, cells,
        entries: shifted, generated: true, difficulty,
        requestedEntries, actualEntries: shifted.length
      };
      this.validateGenerated(puzzle);
      return puzzle;
    }

    generate(wordBank, { category = null, title = "Nová křížovka", difficulty = "medium" } = {}) {
      const level = LEVELS[difficulty] || LEVELS.medium;
      const unique = new Set();
      const filtered = shuffle(wordBank.filter(item => {
        if ((category && item.category !== category) || !item.clue || !item.answer) return false;
        const key = norm(item.answer);
        if (unique.has(key)) return false;
        unique.add(key);
        return tokenize(item.answer).length >= 2;
      }));
      if (!filtered.length) throw new Error("Ve schváleném slovníku nejsou použitelná hesla.");

      let best = [];
      let bestRows = level.size, bestCols = level.size;
      const maxTarget = Math.min(level.max, filtered.length);
      const minTarget = Math.min(level.min, maxTarget);
      const sizes = [level.size, level.size + 2, level.size + 4];

      // Try the requested range first, then gracefully lower the target.
      for (let target = maxTarget; target >= Math.min(minTarget, 2); target--) {
        this.targetEntries = target;
        for (const size of sizes) {
          this.rows = size;
          this.cols = size;
          for (let attempt = 0; attempt < this.maxAttempts; attempt++) {
            const candidates = shuffle(filtered).slice(0, Math.min(filtered.length, 100));
            const seedPool = candidates.slice(0, Math.min(12, candidates.length));
            const seed = seedPool[attempt % seedPool.length];
            const ordered = [seed, ...shuffle(candidates.filter(item => norm(item.answer) !== norm(seed.answer)))];
            const entries = this.attempt(ordered, size, size);
            if (entries.length > best.length) {
              best = entries;
              bestRows = size;
              bestCols = size;
            }
            if (entries.length >= target) {
              return this.buildPuzzle(entries, size, size, title, difficulty, level.max);
            }
          }
        }
        if (best.length >= target) {
          return this.buildPuzzle(best, bestRows, bestCols, title, difficulty, level.max);
        }
      }

      if (best.length >= 2) {
        return this.buildPuzzle(best, bestRows, bestCols, title, difficulty, level.max);
      }
      throw new Error("Nepodařilo se sestavit křížovku ani ze záložních kombinací.");
    }
  }

  window.CrosswordGenerator = CrosswordGenerator;
  window.crosswordTokenize = tokenize;
  window.CROSSWORD_LEVELS = LEVELS;
})();