/* Generátor švédské křížovky s kontrolou kolizí a sousedních slov.
   Každé heslo má vlastní nápovědní políčko; slova se smějí potkat pouze
   v totožném písmeni. CH je jeden herní token. */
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

  class CrosswordGenerator {
    constructor({ rows = 13, cols = 13, targetEntries = 7, maxAttempts = 60 } = {}) {
      this.rows = rows;
      this.cols = cols;
      this.targetEntries = targetEntries;
      this.maxAttempts = maxAttempts;
    }

    blank() {
      return Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
    }

    inside(r, c) {
      return r >= 0 && c >= 0 && r < this.rows && c < this.cols;
    }

    canPlace(board, tokens, r, c, direction, requireCross = true) {
      if (!tokens.length || !["right", "down"].includes(direction)) return false;
      const dr = direction === "down" ? 1 : 0;
      const dc = direction === "right" ? 1 : 0;
      const clueRow = direction === "right" ? r : r - 1;
      const clueCol = direction === "right" ? c - 1 : c;

      // Nápověda musí mít vlastní volné políčko.
      if (!this.inside(clueRow, clueCol) || board[clueRow][clueCol]) return false;

      // Před začátkem a za koncem nesmí pokračovat jiné políčko/slovo.
      const before = [r - dr, c - dc];
      const after = [r + dr * tokens.length, c + dc * tokens.length];
      if (this.inside(...before) && board[before[0]][before[1]]) return false;
      if (this.inside(...after) && board[after[0]][after[1]]) return false;

      let crosses = 0;
      for (let i = 0; i < tokens.length; i++) {
        const y = r + dr * i;
        const x = c + dc * i;
        if (!this.inside(y, x)) return false;

        const cell = board[y][x];
        if (cell) {
          // Překřížení je povoleno jen přes stejné písmeno, nikdy přes nápovědu.
          if (cell.type !== "letter" || cell.token !== tokens[i]) return false;
          crosses++;
          continue;
        }

        // Nové políčko nesmí vytvořit nechtěné vedlejší slovo.
        const sideCells = direction === "right"
          ? [[y - 1, x], [y + 1, x]]
          : [[y, x - 1], [y, x + 1]];
        for (const [sr, sc] of sideCells) {
          if (this.inside(sr, sc) && board[sr][sc]) return false;
        }
      }
      return !requireCross || crosses > 0;
    }

    place(board, item, tokens, r, c, direction, id) {
      if (!this.canPlace(board, tokens, r, c, direction, false)) return null;
      const clueCell = direction === "right" ? [r, c - 1] : [r - 1, c];
      const cells = tokens.map((token, i) => [
        r + (direction === "down" ? i : 0),
        c + (direction === "right" ? i : 0)
      ]);

      // Mutace až po kompletní validaci kandidátního umístění.
      board[clueCell[0]][clueCell[1]] = { type: "clue" };
      cells.forEach(([y, x], i) => {
        if (!board[y][x]) board[y][x] = { type: "letter", token: tokens[i] };
      });
      return {
        id, clue: item.clue, hint: item.hint || "", direction,
        clueCell, cells, answer: tokens
      };
    }

    attempt(items) {
      const board = this.blank();
      const entries = [];
      const seed = items[0];
      const seedTokens = tokenize(seed.answer);
      if (seedTokens.length > this.cols - 1) return entries;

      const row = Math.floor(this.rows / 2);
      const first = this.place(board, seed, seedTokens, row, 1, "right", "gen-1");
      if (!first) return entries;
      entries.push(first);

      const remaining = items.slice(1);
      let guard = 0;
      while (remaining.length && entries.length < this.targetEntries && guard++ < this.maxAttempts * items.length) {
        let placed = false;
        for (let wi = 0; wi < remaining.length && !placed; wi++) {
          const item = remaining[wi];
          const tokens = tokenize(item.answer);
          if (tokens.length < 2 || tokens.length > Math.max(this.rows, this.cols) - 1) continue;

          const options = [];
          for (const existing of entries) {
            const direction = existing.direction === "right" ? "down" : "right";
            existing.cells.forEach(([er, ec], ei) => {
              const shared = existing.answer[ei];
              tokens.forEach((token, ti) => {
                if (token !== shared) return;
                const r = direction === "down" ? er - ti : er;
                const c = direction === "right" ? ec - ti : ec;
                if (this.canPlace(board, tokens, r, c, direction, true)) options.push({ r, c, direction });
              });
            });
          }

          for (const option of shuffle(options)) {
            const entry = this.place(board, item, tokens, option.r, option.c, option.direction, "gen-" + (entries.length + 1));
            if (entry) {
              entries.push(entry);
              remaining.splice(wi, 1);
              placed = true;
              break;
            }
          }
        }
        if (!placed) break;
      }
      return entries;
    }

    validateGenerated(puzzle) {
      const occupied = new Map();
      const clues = new Set();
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

    generate(wordBank, { category = null, title = "Nová křížovka" } = {}) {
      const filtered = wordBank.filter(item =>
        (!category || item.category === category) && item.clue && tokenize(item.answer).length >= 2
      );
      if (filtered.length < 2) throw new Error("Pro zvolené téma není dostatek připravených hesel.");

      let best = [];
      for (let n = 0; n < this.maxAttempts; n++) {
        const shuffled = shuffle(filtered).sort((a, b) => tokenize(b.answer).length - tokenize(a.answer).length);
        const seedPool = shuffled.slice(0, Math.min(8, shuffled.length));
        const seed = seedPool[n % seedPool.length];
        const entries = this.attempt([seed, ...shuffle(shuffled.filter(x => x.id !== seed.id))]);
        if (entries.length > best.length) best = entries;
        if (best.length >= this.targetEntries) break;
      }
      if (best.length < 2) throw new Error("Nepodařilo se sestavit propojenou křížovku. Přidej další hesla nebo zvětši mřížku.");

      const grid = Array.from({ length: this.rows }, () => Array(this.cols).fill("B"));
      best.forEach(entry => {
        const [cr, cc] = entry.clueCell;
        grid[cr][cc] = "C";
        entry.cells.forEach(([r, c]) => { grid[r][c] = "L"; });
      });

      let minR = this.rows, minC = this.cols, maxR = 0, maxC = 0;
      grid.forEach((row, r) => row.forEach((v, c) => {
        if (v !== "B") {
          minR = Math.min(minR, r); minC = Math.min(minC, c);
          maxR = Math.max(maxR, r); maxC = Math.max(maxC, c);
        }
      }));
      const cells = grid.slice(minR, maxR + 1).map(row => row.slice(minC, maxC + 1));
      const shifted = best.map(entry => ({
        ...entry,
        clueCell: [entry.clueCell[0] - minR, entry.clueCell[1] - minC],
        cells: entry.cells.map(([r, c]) => [r - minR, c - minC])
      }));
      const puzzle = {
        id: "generated-" + Date.now(), title,
        rows: cells.length, cols: cells[0].length,
        cells, entries: shifted, generated: true
      };
      this.validateGenerated(puzzle);
      return puzzle;
    }
  }

  window.CrosswordGenerator = CrosswordGenerator;
  window.crosswordTokenize = tokenize;
})();
