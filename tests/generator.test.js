global.window=global;
require("../word-bank.js");
require("../crossword-generator.js");
require("../crossword-engine.js");
const assert=require("node:assert/strict");
const test=require("node:test");
test("CH is tokenized as one crossword cell",()=>{
  assert.deepEqual(global.crosswordTokenize("CHATA"),["CH","A","T","A"]);
});
test("generator returns a valid connected crossword definition",()=>{
  const generator=new global.CrosswordGenerator({rows:13,cols:13,targetEntries:5,maxAttempts:60});
  const puzzle=generator.generate(global.CROSSWORD_WORD_BANK,{title:"Automatický test"});
  assert.ok(puzzle.entries.length>=2);
  assert.equal(puzzle.rows,puzzle.cells.length);
  assert.equal(puzzle.cols,puzzle.cells[0].length);
  assert.doesNotThrow(()=>new global.CrosswordEngine(puzzle));
  for(const entry of puzzle.entries){
    assert.equal(entry.answer.length,entry.cells.length);
    assert.ok(entry.clueCell.every(Number.isInteger));
  }
});
