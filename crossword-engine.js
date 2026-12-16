/* Čistá herní logika bez závislosti na DOM. */
(() => {
  const normalizeToken = value => String(value ?? "").normalize("NFC").toLocaleUpperCase("cs-CZ");
  class CrosswordEngine {
    constructor(puzzle) {
      this.puzzle=puzzle;
      this.entries=puzzle.entries.map(entry=>({...entry,answer:entry.answer.map(normalizeToken),value:Array(entry.cells.length).fill("")}));
      this.activeEntryIndex=0; this.activePosition=0; this.validateDefinition();
    }
    validateDefinition() {
      const errors=[];
      for(const entry of this.entries) {
        if(entry.answer.length!==entry.cells.length) errors.push(entry.id+": počet tokenů odpovědi nesouhlasí s počtem polí.");
        if(!["right","down"].includes(entry.direction)) errors.push(entry.id+": neplatný směr.");
        for(const [r,c] of entry.cells) if(r<0||c<0||r>=this.puzzle.rows||c>=this.puzzle.cols) errors.push(entry.id+": políčko mimo mřížku.");
      }
      if(errors.length) throw new Error(errors.join("\n"));
      return true;
    }
    get activeEntry(){return this.entries[this.activeEntryIndex]??null;}
    selectEntry(index){if(index<0||index>=this.entries.length)return;this.activeEntryIndex=index;this.activePosition=0;}
    setToken(token){if(!this.activeEntry)return;this.activeEntry.value[this.activePosition]=normalizeToken(token);if(this.activePosition<this.activeEntry.cells.length-1)this.activePosition++;}
    eraseToken(){if(!this.activeEntry)return;if(this.activeEntry.value[this.activePosition])this.activeEntry.value[this.activePosition]="";else if(this.activePosition>0){this.activePosition--;this.activeEntry.value[this.activePosition]="";}}
    move(delta){if(this.activeEntry)this.activePosition=Math.max(0,Math.min(this.activeEntry.cells.length-1,this.activePosition+delta));}
    tokenAt(row,col){for(const entry of this.entries){const index=entry.cells.findIndex(([r,c])=>r===row&&c===col);if(index>=0)return entry.value[index]||"";}return "";}
    isCorrect(entry=this.activeEntry){return !!entry&&entry.value.every((token,i)=>token===entry.answer[i]);}
    get completedCount(){return this.entries.filter(entry=>this.isCorrect(entry)).length;}
  }
  window.CrosswordEngine=CrosswordEngine;
})();