/* Herní logika s jedním sdíleným stavem políček. Průsečíky proto sdílí stejné písmeno. */
(() => {
  const normalizeToken=value=>String(value??"").normalize("NFC").toLocaleUpperCase("cs-CZ");
  class CrosswordEngine {
    constructor(puzzle){
      this.puzzle=puzzle;
      this.entries=puzzle.entries.map(entry=>({...entry,answer:entry.answer.map(normalizeToken)}));
      this.letters=new Map();this.activeEntryIndex=0;this.activePosition=0;this.validateDefinition();
    }
    key(row,col){return row+","+col;}
    validateDefinition(){
      const errors=[],known=new Map();
      for(const entry of this.entries){
        if(entry.answer.length!==entry.cells.length)errors.push(entry.id+": počet tokenů odpovědi nesouhlasí s počtem polí.");
        if(!["right","down"].includes(entry.direction))errors.push(entry.id+": neplatný směr.");
        for(let i=0;i<entry.cells.length;i++){
          const [r,c]=entry.cells[i],token=entry.answer[i];
          if(r<0||c<0||r>=this.puzzle.rows||c>=this.puzzle.cols)errors.push(entry.id+": políčko mimo mřížku.");
          const key=this.key(r,c);if(known.has(key)&&known.get(key)!==token)errors.push("Nesouhlasící písmena v průsečíku "+key+".");else known.set(key,token);
        }
        const [cr,cc]=entry.clueCell;if(cr<0||cc<0||cr>=this.puzzle.rows||cc>=this.puzzle.cols)errors.push(entry.id+": nápověda mimo mřížku.");
      }
      if(errors.length)throw new Error(errors.join("\n"));return true;
    }
    get activeEntry(){return this.entries[this.activeEntryIndex]??null;}
    selectEntry(index){if(index<0||index>=this.entries.length)return;this.activeEntryIndex=index;this.activePosition=0;}
    setToken(token){const e=this.activeEntry;if(!e)return;const [r,c]=e.cells[this.activePosition];this.letters.set(this.key(r,c),normalizeToken(token));if(this.activePosition<e.cells.length-1)this.activePosition++;}
    eraseToken(){const e=this.activeEntry;if(!e)return;let [r,c]=e.cells[this.activePosition],key=this.key(r,c);if(this.letters.has(key))this.letters.delete(key);else if(this.activePosition>0){this.activePosition--;[r,c]=e.cells[this.activePosition];this.letters.delete(this.key(r,c));}}
    clearEntry(){const e=this.activeEntry;if(!e)return;e.cells.forEach(([r,c])=>this.letters.delete(this.key(r,c)));this.activePosition=0;}
    move(delta){const e=this.activeEntry;if(e)this.activePosition=Math.max(0,Math.min(e.cells.length-1,this.activePosition+delta));}
    tokenAt(row,col){return this.letters.get(this.key(row,col))||"";}
    valueFor(entry=this.activeEntry){return entry.cells.map(([r,c])=>this.tokenAt(r,c));}
    isCorrect(entry=this.activeEntry){return !!entry&&this.valueFor(entry).every((token,i)=>token===entry.answer[i]);}
    get completedCount(){return this.entries.filter(entry=>this.isCorrect(entry)).length;}
  }
  window.CrosswordEngine=CrosswordEngine;
})();