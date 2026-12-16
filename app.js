(() => {
  const puzzle=window.CROSSWORD_PUZZLE, engine=new window.CrosswordEngine(puzzle);
  const grid=document.getElementById("grid"), preview=document.getElementById("answer-preview"), keyboard=document.getElementById("keyboard");
  document.getElementById("puzzle-title").textContent=puzzle.title; grid.style.setProperty("--cols",puzzle.cols);
  const clueMap=new Map(puzzle.entries.map((entry,index)=>[entry.clueCell.join(","),index]));
  const alphabet=["A","Á","B","C","Č","D","Ď","E","É","Ě","F","G","H","CH","I","Í","J","K","L","M","N","Ň","O","Ó","P","Q","R","Ř","S","Š","T","Ť","U","Ú","Ů","V","W","X","Y","Ý","Z","Ž"];
  function renderGrid(){
    grid.innerHTML="";
    for(let r=0;r<puzzle.rows;r++)for(let c=0;c<puzzle.cols;c++){
      const type=puzzle.cells[r][c], index=clueMap.get(r+","+c), button=document.createElement("button");
      button.type="button"; button.className="cell "+(type==="B"?"block":type==="C"?"clue":"letter");
      if(type==="B"){button.disabled=true;button.setAttribute("aria-hidden","true");}
      else if(type==="C"){const entry=puzzle.entries[index];button.textContent=entry.clue+" "+(entry.direction==="right"?"→":"↓");button.addEventListener("click",()=>{engine.selectEntry(index);render();});}
      else {button.textContent=engine.tokenAt(r,c);const active=engine.activeEntry.cells.some(([rr,cc])=>rr===r&&cc===c);if(active)button.classList.add("active");button.addEventListener("click",()=>{const pos=engine.activeEntry.cells.findIndex(([rr,cc])=>rr===r&&cc===c);if(pos>=0){engine.activePosition=pos;render();}});}
      grid.appendChild(button);
    }
  }
  function render(){
    renderGrid();const entry=engine.activeEntry;
    document.getElementById("clue-text").textContent=entry.clue;document.getElementById("clue-arrow").textContent=entry.direction==="right"?"→":"↓";
    document.getElementById("clue-help").textContent=entry.hint||"Doplň správnou odpověď.";
    preview.innerHTML="";entry.value.forEach((token,index)=>{const span=document.createElement("span");span.className="preview-cell"+(index===engine.activePosition?" current":"");span.textContent=token;preview.appendChild(span);});
    document.getElementById("progress").textContent=engine.completedCount+" / "+engine.entries.length;
  }
  alphabet.forEach(token=>{const button=document.createElement("button");button.type="button";button.className="key";button.textContent=token;button.addEventListener("click",()=>{engine.setToken(token);render();});keyboard.appendChild(button);});
  const erase=document.createElement("button");erase.type="button";erase.className="key wide";erase.textContent="⌫ Mazat";erase.addEventListener("click",()=>{engine.eraseToken();render();});keyboard.appendChild(erase);
  document.addEventListener("keydown",event=>{
    if(event.key==="Backspace"){engine.eraseToken();render();return;}
    if(event.key==="ArrowRight"||event.key==="ArrowDown"){engine.move(1);render();return;}
    if(event.key==="ArrowLeft"||event.key==="ArrowUp"){engine.move(-1);render();return;}
    const key=event.key.toLocaleUpperCase("cs-CZ");if(alphabet.includes(key)){engine.setToken(key);render();}
  });
  document.getElementById("clear-word").addEventListener("click",()=>{engine.activeEntry.value.fill("");engine.activePosition=0;render();});
  document.getElementById("check-word").addEventListener("click",()=>{document.getElementById("clue-help").textContent=engine.isCorrect()?"Správně! Výborně.":"Zatím to nesedí. Zkus to ještě jednou.";});
  document.getElementById("next-clue").addEventListener("click",()=>{engine.selectEntry((engine.activeEntryIndex+1)%engine.entries.length);render();});
  document.getElementById("prev-clue").addEventListener("click",()=>{engine.selectEntry((engine.activeEntryIndex-1+engine.entries.length)%engine.entries.length);render();});
  render();
})();