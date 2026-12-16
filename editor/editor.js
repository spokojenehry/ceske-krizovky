(()=>{
const $=id=>document.getElementById(id),tokenize=s=>(String(s||"").normalize("NFC").toLocaleUpperCase("cs-CZ").replace(/\s+/g,"").match(/CH|./gu)||[]);
let rows=11,cols=11,entries=[];
function setStatus(message,ok=false){$("status").textContent=message;$("status").style.color=ok?"#9ef0ce":"#ff8db1";}
function coords(entry){return entry.cells.map(([r,c])=>r+","+c);}
function build(){
 const board=Array.from({length:rows},()=>Array(cols).fill(null));
 for(const e of entries){board[e.clueCell[0]][e.clueCell[1]]={type:"clue",text:e.clue,direction:e.direction};e.cells.forEach(([r,c],i)=>board[r][c]={type:"letter",token:e.answer[i]});}
 $("grid").style.setProperty("--cols",cols);$("grid").innerHTML="";
 board.forEach((line,r)=>line.forEach((cell,c)=>{const div=document.createElement("div");div.className="editor-cell "+(!cell?"block":cell.type);if(cell?.type==="clue")div.textContent=cell.text+" "+(cell.direction==="right"?"→":"↓");else if(cell?.type==="letter")div.textContent=cell.token;$("grid").append(div);}));
 $("count").textContent=entries.length+" hesel";$("entries").innerHTML="";
 entries.forEach((e,i)=>{const li=document.createElement("li");li.textContent=(i+1)+". "+e.clue+" — "+e.answer.join("")+" ("+(e.direction==="right"?"vodorovně":"svisle")+")";$("entries").append(li);});
}
function addEntry(){
 const clue=$("clue").value.trim(),tokens=tokenize($("answer").value),direction=$("direction").value;
 const r=Number($("row").value)-1,c=Number($("col").value)-1;
 if(!clue||!tokens.length){setStatus("Vyplň nápovědu i odpověď.");return;}
 const dr=direction==="down"?1:0,dc=direction==="right"?1:0,cr=direction==="right"?r:r-1,cc=direction==="right"?c-1:c;
 if(cr<0||cc<0||cr>=rows||cc>=cols){setStatus("Před prvním písmenem musí být místo pro nápovědu.");return;}
 const board=new Map(),clueCells=new Set();entries.forEach(e=>{e.cells.forEach(([y,x],i)=>board.set(y+","+x,e.answer[i]));clueCells.add(e.clueCell.join(","));});
 if(board.has(cr+","+cc)){setStatus("Políčko pro nápovědu už obsahuje písmeno.");return;}
 const cells=[];
 for(let i=0;i<tokens.length;i++){const y=r+dr*i,x=c+dc*i;if(y<0||x<0||y>=rows||x>=cols){setStatus("Odpověď se nevejde do mřížky.");return;}const key=y+","+x;if(clueCells.has(key)){setStatus("Odpověď nemůže procházet přes nápovědní políčko.");return;}if(board.has(key)&&board.get(key)!==tokens[i]){setStatus("Průsečík "+(y+1)+"/"+(x+1)+" má jiné písmeno.");return;}cells.push([y,x]);}
 if(entries.some(e=>e.clueCell[0]===cr&&e.clueCell[1]===cc)){setStatus("Na tomto místě už je nápověda.");return;}
 entries.push({id:"manual-"+(entries.length+1),clue,hint:"",direction,clueCell:[cr,cc],cells,answer:tokens});build();setStatus("Heslo přidáno.",true);$("clue").value="";$("answer").value="";
}
function exportPuzzle(){
 if(!entries.length){setStatus("Nejdřív přidej alespoň jedno heslo.");return;}
 const cells=Array.from({length:rows},()=>Array(cols).fill("B"));entries.forEach(e=>{cells[e.clueCell[0]][e.clueCell[1]]="C";e.cells.forEach(([r,c])=>cells[r][c]="L");});
 const puzzle={id:"manual-"+Date.now(),title:$("title").value.trim()||"Autorská křížovka",rows,cols,cells,entries};
 const blob=new Blob([JSON.stringify(puzzle,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="krizovka-"+puzzle.id+".json";a.click();URL.revokeObjectURL(url);setStatus("JSON křížovky byl připraven ke stažení.",true);
}
$("resize").onclick=()=>{const r=Number($("rows").value),c=Number($("cols").value);if(r<5||c<5||r>25||c>25){setStatus("Rozměry musí být 5 až 25.");return;}rows=r;cols=c;entries=[];build();setStatus("Nová prázdná mřížka připravena.",true);};
$("add").onclick=addEntry;$("undo").onclick=()=>{entries.pop();build();setStatus("Poslední heslo odebráno.",true);};$("export").onclick=exportPuzzle;build();
})();