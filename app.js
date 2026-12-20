(() => {
  let bank = [];
  const generator = new window.CrosswordGenerator({ maxAttempts: 24 });
  const difficultySelect = document.getElementById("difficulty");
  let puzzle, engine;
  let validationResults = null;
  function setAnswerToken(token) { validationResults = null; engine.setToken(token); }
  function eraseAnswerToken() { validationResults = null; engine.eraseToken(); }
  const grid = document.getElementById("grid");
  const preview = document.getElementById("answer-preview");
  const keyboard = document.getElementById("keyboard");
  const nativeKeyboardInput = document.getElementById("native-keyboard-input");
  const touchKeyboardMode = document.getElementById("touch-keyboard-mode");
  const deviceKeyboardMode = document.getElementById("device-keyboard-mode");
  let keyboardMode = "touch";
  const clueHelp = document.getElementById("clue-help");
  const alphabet = ["A","Á","B","C","Č","D","Ď","E","É","Ě","F","G","H","CH","I","Í","J","K","L","M","N","Ň","O","Ó","P","Q","R","Ř","S","Š","T","Ť","U","Ú","Ů","V","W","X","Y","Ý","Z","Ž"];

  function createPuzzle(title) {
    return generator.generate(bank, {
      title,
      difficulty: difficultySelect ? difficultySelect.value : "medium"
    });
  }

  function showFallbackPuzzle(message) {
    if (!window.CROSSWORD_PUZZLE) throw new Error(message || "Není dostupná ani záložní křížovka.");
    const fallback = {
      ...window.CROSSWORD_PUZZLE,
      title: "Záložní luštění",
      entries: window.CROSSWORD_PUZZLE.entries.map(entry => ({
        ...entry,
        cells: entry.cells.map(cell => [...cell]),
        clueCell: [...entry.clueCell],
        answer: [...entry.answer]
      }))
    };
    startPuzzle(fallback);
    clueHelp.textContent = message || "Zobrazuji připravenou záložní křížovku.";
  }

  function fitCrosswordGrid() {
    if (!puzzle || !grid) return;

    const panel = grid.parentElement;
    const column = panel && panel.parentElement;
    const footer = column && column.querySelector(":scope > .board-footer");
    if (!panel || !column) return;

    const landscape = window.matchMedia("(orientation: landscape)").matches;
    if (!landscape) {
      for (const property of ["grid-template-columns","grid-template-rows","width","height","max-width","position"]) {
        grid.style.removeProperty(property);
      }
      panel.style.removeProperty("height");
      return;
    }

    const cols = Number(puzzle.cols);
    const rows = Number(puzzle.rows);
    if (!cols || !rows) return;

    const panelStyle = getComputedStyle(panel);
    const gridStyle = getComputedStyle(grid);
    const gridRect = grid.getBoundingClientRect();
    const footerHeight = footer ? footer.getBoundingClientRect().height : 0;
    const footerGap = footer ? (parseFloat(getComputedStyle(footer).marginTop) || 0) : 0;
    const paddingBottom = parseFloat(panelStyle.paddingBottom) || 0;
    const columnGap = parseFloat(gridStyle.columnGap) || 0;
    const rowGap = parseFloat(gridStyle.rowGap) || 0;
    const innerWidth = panel.clientWidth
      - (parseFloat(panelStyle.paddingLeft) || 0)
      - (parseFloat(panelStyle.paddingRight) || 0);

    // CSS grid gaps consume real space in addition to the cell tracks.
    // Include every gap in both axes before choosing the square cell size.
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const availableHeight = Math.max(0,
      viewportHeight - gridRect.top - footerHeight - footerGap - paddingBottom - 12
    );
    const widthForTracks = innerWidth - columnGap * (cols - 1);
    const heightForTracks = availableHeight - rowGap * (rows - 1);
    const cell = Math.floor(Math.min(widthForTracks / cols, heightForTracks / rows));
    if (cell < 1) return;

    const gridWidth = cols * cell + columnGap * (cols - 1);
    const gridHeight = rows * cell + rowGap * (rows - 1);
    grid.style.gridTemplateColumns = `repeat(${cols}, ${cell}px)`;
    grid.style.gridTemplateRows = `repeat(${rows}, ${cell}px)`;
    grid.style.width = gridWidth + "px";
    grid.style.height = gridHeight + "px";
    grid.style.maxWidth = "none";
    grid.style.position = "relative";

    // The grid is a normal-flow child of the panel. Let the panel's natural
    // height include the complete grid (including gaps and padding); never
    // manually approximate the panel height in Safari.
    panel.style.removeProperty("height");
  }

  function startPuzzle(nextPuzzle) {
    puzzle = nextPuzzle;
    engine = new window.CrosswordEngine(puzzle);
    document.getElementById("puzzle-title").textContent = puzzle.title;
    grid.style.setProperty("--cols", puzzle.cols);
    grid.style.setProperty("--rows", puzzle.rows);
    render();
  }

  function entriesForCell(row, col) {
    return puzzle.entries
      .map((entry, index) => ({ entry, index, position: entry.cells.findIndex(([r, c]) => r === row && c === col) }))
      .filter(item => item.position >= 0);
  }

  function focusNativeKeyboard() {
    if (keyboardMode !== "device" || !nativeKeyboardInput) return;
    nativeKeyboardInput.focus({ preventScroll: true });
  }

  function setKeyboardMode(mode) {
    keyboardMode = mode === "device" ? "device" : "touch";
    const useDevice = keyboardMode === "device";
    keyboard.classList.toggle("is-hidden", useDevice);
    touchKeyboardMode.classList.toggle("is-active", !useDevice);
    deviceKeyboardMode.classList.toggle("is-active", useDevice);
    touchKeyboardMode.setAttribute("aria-pressed", String(!useDevice));
    deviceKeyboardMode.setAttribute("aria-pressed", String(useDevice));
    if (useDevice) {
      // Called directly from the user's button tap so iOS/iPadOS may open its native keyboard.
      nativeKeyboardInput.value = "";
      focusNativeKeyboard();
    } else {
      nativeKeyboardInput.blur();
    }
  }

  touchKeyboardMode.addEventListener("click", () => setKeyboardMode("touch"));
  deviceKeyboardMode.addEventListener("click", () => setKeyboardMode("device"));

  function selectCell(row, col) {
    const matches = entriesForCell(row, col);
    if (!matches.length) return;

    let selected = matches.find(item => item.index === engine.activeEntryIndex);
    if (matches.length > 1 && selected) {
      const current = matches.indexOf(selected);
      selected = matches[(current + 1) % matches.length];
    } else if (!selected) {
      selected = matches[0];
    }

    engine.selectEntry(selected.index);
    engine.activePosition = selected.position;
    render();
    focusNativeKeyboard();
  }

  // Dynamically fit the complete clue into its square, using the real rendered cell size.
  function fitClueCell(button, clueText) {
    const arrow = button.querySelector(".clue-arrow-cell");
    if (!arrow) return;
    const sizes = [];
    for (let size = 9; size >= 4.25; size -= 0.25) sizes.push(size);
    for (const size of sizes) {
      clueText.style.fontSize = size + "px";
      clueText.style.lineHeight = "1.04";
      // Force layout so scrollHeight reflects this font size and the actual mobile cell width.
      if (clueText.scrollHeight <= clueText.clientHeight + 1) return;
    }
    clueText.style.fontSize = "4.25px";
  }

  function fitAllClueCells() {
    grid.querySelectorAll(".cell.clue").forEach(button => {
      const clueText = button.querySelector(".clue-text");
      if (clueText) fitClueCell(button, clueText);
    });
  }

  // Fit the visible glyph to the real inner box of its own square.
  // Measure the rendered element (not scrollWidth alone), because Safari can
  // report stale/oversized scroll metrics for max-content inline children.
  function fitLetterCell(button) {
    const token = button.querySelector(".letter-token");
    if (!token) return;

    token.style.display = "inline-block";
    token.style.width = "max-content";
    token.style.maxWidth = "none";
    token.style.whiteSpace = "nowrap";
    token.style.lineHeight = "1";
    token.style.transform = "none";

    const style = getComputedStyle(button);
    const horizontalInset =
      (parseFloat(style.borderLeftWidth) || 0) +
      (parseFloat(style.borderRightWidth) || 0) +
      (parseFloat(style.paddingLeft) || 0) +
      (parseFloat(style.paddingRight) || 0) + 4;
    const verticalInset =
      (parseFloat(style.borderTopWidth) || 0) +
      (parseFloat(style.borderBottomWidth) || 0) +
      (parseFloat(style.paddingTop) || 0) +
      (parseFloat(style.paddingBottom) || 0) + 4;
    const availableWidth = Math.max(1, button.clientWidth - horizontalInset);
    const availableHeight = Math.max(1, button.clientHeight - verticalInset);
    const base = Math.min(availableWidth, availableHeight);
    let size = Math.max(4, base * 0.78);

    // Re-measure after each font-size change; this also forces Safari layout.
    for (let attempt = 0; attempt < 48; attempt++) {
      token.style.fontSize = size + "px";
      const rect = token.getBoundingClientRect();
      if (rect.width <= availableWidth && rect.height <= availableHeight) break;
      size *= 0.88;
    }
    token.style.fontSize = Math.max(3, size) + "px";
  }

  function fitAllLetterCells() {
    grid.querySelectorAll(".cell.letter").forEach(fitLetterCell);
  }

  // Google/web fonts may finish loading after the first render. Refit letters
  // once the final font metrics are available, otherwise glyphs can grow past cells.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => requestAnimationFrame(fitAllLetterCells));
  }

  window.addEventListener("resize", () => requestAnimationFrame(() => {
    fitCrosswordGrid();
    fitAllClueCells();
    fitAllLetterCells();
  }));
  window.addEventListener("orientationchange", () => requestAnimationFrame(fitCrosswordGrid));

  function renderGrid() {
    grid.innerHTML = "";
    const clueMap = new Map(puzzle.entries.map((entry, index) => [entry.clueCell.join(","), index]));

    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        const type = puzzle.cells[r][c];
        const index = clueMap.get(r + "," + c);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cell " + (type === "B" ? "block" : type === "C" ? "clue" : "letter");

        if (type === "B") {
          button.disabled = true;
          button.setAttribute("aria-hidden", "true");
        } else if (type === "C") {
          const entry = puzzle.entries[index];
          const clueText = document.createElement("span");
          clueText.className = "clue-text";
          clueText.textContent = entry.clue;
          const arrow = document.createElement("span");
          arrow.className = "clue-arrow-cell";
          arrow.textContent = entry.direction === "right" ? "→" : "↓";
          const clueLength = Array.from(entry.clue).length;
          if (clueLength > 34) button.classList.add("clue-long");
          else if (clueLength > 23) button.classList.add("clue-medium");
          button.append(clueText, arrow);
          button.setAttribute("aria-label", "Nápověda: " + entry.clue);
          button.addEventListener("click", () => {
            engine.selectEntry(index);
            render();
            focusNativeKeyboard();
          });
        } else {
          const token = document.createElement("span");
          token.className = "letter-token";
          token.textContent = engine.tokenAt(r, c);
          button.appendChild(token);
          const active = engine.activeEntry.cells.some(([rr, cc]) => rr === r && cc === c);
          if (active) button.classList.add("active");
          if (validationResults) puzzle.entries.forEach((entry, entryIndex) => { const position = entry.cells.findIndex(([rr, cc]) => rr === r && cc === c); if (position < 0 || !validationResults.has(entryIndex)) return; const status = validationResults.get(entryIndex) ? "correct" : "wrong"; const axis = entry.direction === "right" ? "horizontal" : "vertical"; const edge = position === 0 ? "start" : position === entry.cells.length - 1 ? "end" : "middle"; button.classList.add("answer-" + status, "answer-" + status + "-" + axis + "-" + edge); });
          button.setAttribute("aria-label", "Vybrat políčko " + (r + 1) + ", " + (c + 1));
          button.addEventListener("click", () => selectCell(r, c));
        }
        grid.appendChild(button);
        if (type === "C") {
          const clueText = button.querySelector(".clue-text");
          requestAnimationFrame(() => fitClueCell(button, clueText));
        }
      }
    }
    requestAnimationFrame(() => {
      fitCrosswordGrid();
      fitAllClueCells();
      fitAllLetterCells();
      if (validationResults) {
        puzzle.entries.forEach((entry, index) => {
          if (!validationResults.has(index) || !entry.cells.length) return;
          const first = entry.cells[0], last = entry.cells[entry.cells.length - 1];
          const startCell = grid.children[first[0] * puzzle.cols + first[1]];
          const endCell = grid.children[last[0] * puzzle.cols + last[1]];
          if (!startCell || !endCell) return;
          // Measure every cell and the grid in the same viewport coordinate space,
          // then convert the differences back to grid-local coordinates. This avoids
          // Safari's stale/offsetParent-dependent offsetLeft values after scrolling,
          // visual-viewport changes, and responsive grid resizing.
          const gridRect = grid.getBoundingClientRect();
          const startRect = startCell.getBoundingClientRect();
          const endRect = endCell.getBoundingClientRect();
          const left = startRect.left - gridRect.left;
          const top = startRect.top - gridRect.top;
          const right = entry.direction === "right" ? endRect.right - gridRect.left : startRect.right - gridRect.left;
          const bottom = entry.direction === "down" ? endRect.bottom - gridRect.top : startRect.bottom - gridRect.top;
          const outline = document.createElement("span");
          outline.className = "answer-outline " + (validationResults.get(index) ? "correct" : "wrong");
          outline.style.left = left + "px";
          outline.style.top = top + "px";
          outline.style.width = (right - left) + "px";
          outline.style.height = (bottom - top) + "px";
          grid.appendChild(outline);
        });
      }
    });
  }

  function render() {
    renderGrid();
    const entry = engine.activeEntry;
    document.getElementById("clue-text").textContent = entry.clue;
    document.getElementById("clue-arrow").textContent = entry.direction === "right" ? "→" : "↓";
    clueHelp.textContent = entry.hint || "Doplň správnou odpověď.";
    preview.innerHTML = "";
    engine.valueFor(entry).forEach((token, index) => {
      const span = document.createElement("button");
      span.type = "button";
      span.className = "preview-cell" + (index === engine.activePosition ? " current" : "");
      if (validationResults && validationResults.has(engine.activeEntryIndex)) span.classList.add(validationResults.get(engine.activeEntryIndex) ? "answer-correct" : "answer-wrong");
      span.textContent = token;
      span.setAttribute("aria-label", "Písmeno " + (index + 1) + ". Upravit.");
      span.addEventListener("click", () => { engine.activePosition = index; render(); focusNativeKeyboard(); });
      preview.appendChild(span);
    });
    document.getElementById("progress").textContent = engine.completedCount + " / " + engine.entries.length;
  }

  function renderKeyboard() {
    keyboard.innerHTML = "";
    alphabet.forEach(token => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "key";
      button.textContent = token;
      button.addEventListener("click", () => {
        setAnswerToken(token);
        render();
      });
      keyboard.appendChild(button);
    });
    const erase = document.createElement("button");
    erase.type = "button";
    erase.className = "key wide";
    erase.textContent = "⌫ Mazat";
    erase.addEventListener("click", () => {
      eraseAnswerToken();
      render();
    });
    keyboard.appendChild(erase);
  }

  function nextEntry(delta) {
    engine.selectEntry((engine.activeEntryIndex + delta + puzzle.entries.length) % puzzle.entries.length);
    render();
  }

  let pendingC = false;
  let pendingTimer = null;
  document.addEventListener("keydown", event => {
    if (!engine) return;
    const fromNativeInput = event.target === nativeKeyboardInput;
    if (fromNativeInput && (event.key.length === 1 || event.key === "Backspace" || event.key.startsWith("Arrow"))) {
      event.preventDefault();
    }
    if (event.key === "Backspace") {
      event.preventDefault();
      pendingC = false;
      clearTimeout(pendingTimer);
      eraseAnswerToken();
      render();
      return;
    }
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      engine.move(1);
      render();
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      engine.move(-1);
      render();
      return;
    }
    if (event.key.length !== 1) return;
    const key = event.key.toLocaleUpperCase("cs-CZ");
    if (pendingC) {
      clearTimeout(pendingTimer);
      pendingC = false;
      if (key === "H") {
        setAnswerToken("CH");
        render();
        return;
      }
      setAnswerToken("C");
    }
    if (key === "C") {
      pendingC = true;
      pendingTimer = setTimeout(() => {
        if (pendingC) {
          pendingC = false;
          setAnswerToken("C");
          render();
        }
      }, 450);
      render();
      return;
    }
    if (alphabet.includes(key)) {
      setAnswerToken(key);
      render();
      if (fromNativeInput) focusNativeKeyboard();
    }
  });

  // Fallback for mobile keyboards that deliver committed text through input/composition events.
  nativeKeyboardInput.addEventListener("input", () => {
    const value = nativeKeyboardInput.value;
    nativeKeyboardInput.value = "";
    if (!value || !engine) return;
    const normalized = value.normalize("NFC").toLocaleUpperCase("cs-CZ");
    const tokens = normalized.match(/CH|[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/gu) || [];
    tokens.forEach(token => {
      if (alphabet.includes(token)) setAnswerToken(token);
    });
    if (tokens.length) render();
  });
  nativeKeyboardInput.addEventListener("compositionend", () => {
    if (nativeKeyboardInput.value) {
      const committed = nativeKeyboardInput.value;
      nativeKeyboardInput.value = "";
      const normalized = committed.normalize("NFC").toLocaleUpperCase("cs-CZ");
      const tokens = normalized.match(/CH|[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/gu) || [];
      tokens.forEach(token => { if (alphabet.includes(token)) setAnswerToken(token); });
      if (tokens.length) render();
    }
  });

  document.getElementById("clear-word").addEventListener("click", () => {
    engine.clearEntry();
    render();
  });

  document.getElementById("check-current-word").addEventListener("click", () => {
    const entry = engine.activeEntry;
    const answer = engine.valueFor(entry);

    if (answer.some(token => !token)) {
      clueHelp.textContent = "Slovo „" + entry.clue + "“ ještě není dokončené.";
    } else if (engine.isCorrect(entry)) {
      clueHelp.textContent = "Správně! Slovo „" + entry.clue + "“ je vyřešené.";
    } else {
      clueHelp.textContent = "Pozor, slovo „" + entry.clue + "“ není správně.";
    }
  });

  document.getElementById("check-word").addEventListener("click", () => {
    let correct = 0;
    let incomplete = 0;
    let incorrect = 0;
    validationResults = new Map();
    engine.entries.forEach((entry, index) => { const answer = engine.valueFor(entry); const complete = answer.every(Boolean); const isCorrect = complete && engine.isCorrect(entry); validationResults.set(index, isCorrect); if (!complete) incomplete++; else if (isCorrect) correct++; else incorrect++; });
    render();

    if (correct === engine.entries.length) {
      clueHelp.textContent = "Výborně! Celá křížovka je správně vyřešená.";
      return;
    }

    const parts = [correct + " / " + engine.entries.length + " slov správně"];
    if (incomplete) parts.push(incomplete + " " + (incomplete === 1 ? "slovo není dokončené" : incomplete < 5 ? "slova nejsou dokončená" : "slov není dokončených"));
    if (incorrect) parts.push(incorrect + " " + (incorrect === 1 ? "chybné slovo" : incorrect < 5 ? "chybná slova" : "chybných slov"));
    clueHelp.textContent = "Kontrola celé křížovky: " + parts.join(", ") + ".";
  });

  document.getElementById("next-clue").addEventListener("click", () => nextEntry(1));
  document.getElementById("prev-clue").addEventListener("click", () => nextEntry(-1));
  document.getElementById("new-puzzle").addEventListener("click", () => {
    try {
      startPuzzle(createPuzzle("Nové luštění"));
    } catch (error) {
      clueHelp.textContent = error.message;
    }
  });

  async function loadWordBank() {
    const supabaseUrl = "https://xxsuvbqsbihelvopzstl.supabase.co";
    const publishableKey = "sb_publishable_V3Yijo6AesA7doEMMObSqA_iQDlR95z";
    const endpoint = supabaseUrl + "/rest/v1/crossword_words?select=id,answer,clue,hint,category_id&is_active=eq.true&editorial_status=eq.approved&order=answer.asc";
    const response = await fetch(endpoint, {
      headers: { apikey: publishableKey },
      cache: "no-store"
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error("Slovník se nepodařilo načíst ze Supabase (" + response.status + "). " + detail.slice(0, 180));
    }
    const rows = await response.json();
    const seen = new Set();
    bank = rows.filter(row => row.answer && row.clue).map(row => ({
      id: row.id, answer: row.answer, clue: row.clue, hint: row.hint || "",
      category: row.category_id || "vseobecne"
    })).filter(row => {
      const key = row.answer.normalize("NFC").toLocaleUpperCase("cs-CZ").replace(/\\s+/g, "");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (bank.length < 2) throw new Error("V databázi jsou méně než dvě použitelná schválená hesla.");
    return bank.length;
  }

  renderKeyboard();
  setKeyboardMode("touch");
  document.getElementById("new-puzzle").disabled = true;
  clueHelp.textContent = "Načítám schválený slovník z databáze…";
  loadWordBank().then(count => {
    document.getElementById("new-puzzle").disabled = false;
    try {
      startPuzzle(createPuzzle("První luštění"));
      clueHelp.textContent = "Slovník načten ze Supabase: " + count + " hesel.";
    } catch (generationError) {
      console.error(generationError);
      showFallbackPuzzle("Automatické sestavení se nepodařilo. Zobrazuji záložní křížovku.");
    }
  }).catch(error => {
    console.error(error);
    document.getElementById("new-puzzle").disabled = false;
    showFallbackPuzzle("Slovník se nepodařilo načíst. Zobrazuji připravenou záložní křížovku.");
  });
})();