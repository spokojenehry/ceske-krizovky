/* Ukázková švédská křížovka. Odpovědi jsou tokenizované; CH se později přidá jako jeden token. */
window.CROSSWORD_PUZZLE = {
  id:"demo-001", title:"První luštění", rows:5, cols:7,
  cells:[
    ["C","L","L","L","B","B","B"],
    ["B","B","B","B","B","B","B"],
    ["C","L","L","L","L","B","B"],
    ["B","B","B","B","B","B","B"],
    ["B","B","B","B","B","B","B"]
  ],
  entries:[
    {id:"e1",clue:"Les",hint:"Místo plné stromů.",direction:"right",clueCell:[0,0],cells:[[0,1],[0,2],[0,3]],answer:["L","E","S"]},
    {id:"e2",clue:"Voda",hint:"Přirozený vodní tok.",direction:"right",clueCell:[2,0],cells:[[2,1],[2,2],[2,3],[2,4]],answer:["Ř","E","K","A"]}
  ]
};