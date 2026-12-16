/* Jednoduchý deterministicky testovatelný generátor švédské mřížky.
   Vstupem jsou redakčně připravené položky {answer, clue, hint}.
   CH se tokenizuje jako jedno políčko. */
(() => {
  const norm=s=>String(s??"").normalize("NFC").toLocaleUpperCase("cs-CZ").replace(/\s+/g,"");
  const tokenize=s=>norm(s).replace(/CH/g,"{CH}").split("").map(t=>t==="{CH}"?"CH":t);
  const shuffle=a=>{const x=[...a];for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;};
  class CrosswordGenerator {
    constructor({rows=13,cols=13,targetEntries=7,maxAttempts=35}={}){this.rows=rows;this.cols=cols;this.targetEntries=targetEntries;this.maxAttempts=maxAttempts;}
    blank(){return Array.from({length:this.rows},()=>Array(this.cols).fill(null));}
    canPlace(board,tokens,r,c,direction,requireCross=true){
      const dr=direction==="down"?1:0,dc=direction==="right"?1:0;
      const cr=direction==="right"?r:r-1,cc=direction==="right"?c-1:c;
      if(cr<0||cc<0||cr>=this.rows||cc>=this.cols||board[cr][cc])return false;
      let crosses=0;
      for(let i=0;i<tokens.length;i++){
        const y=r+dr*i,x=c+dc*i;
        if(y<0||x<0||y>=this.rows||x>=this.cols)return false;
        const cell=board[y][x];
        if(cell){if(cell.type!=="letter"||cell.token!==tokens[i])return false;crosses++;}
      }
      return !requireCross||crosses>0;
    }
    place(board,item,tokens,r,c,direction,id){
      if(!this.canPlace(board,tokens,r,c,direction,false))return null;
      const clueRow=direction==="right"?r:r-1,clueCol=direction==="right"?c-1:c;
      board[clueRow][clueCol]={type:"clue"};
      const cells=[];
      tokens.forEach((token,i)=>{const y=r+(direction==="down"?i:0),x=c+(direction==="right"?i:0);if(!board[y][x])board[y][x]={type:"letter",token};cells.push([y,x]);});
      return {id,clue:item.clue,hint:item.hint||"",direction,clueCell:[clueRow,clueCol],cells,answer:tokens};
    }
    attempt(items){
      const board=this.blank(),entries=[];
      const seed=items[0],seedTokens=tokenize(seed.answer);
      if(seedTokens.length>this.cols-1)return entries;
      const row=Math.floor(this.rows/2),col=1;
      const first=this.place(board,seed,seedTokens,row,col,"right","gen-1");
      if(!first)return entries;entries.push(first);
      let remaining=items.slice(1),guard=0;
      while(remaining.length&&entries.length<this.targetEntries&&guard++<this.maxAttempts*items.length){
        let placed=false;
        for(let wi=0;wi<remaining.length&&!placed;wi++){
          const item=remaining[wi],tokens=tokenize(item.answer);
          if(tokens.length<2||tokens.length>Math.max(this.rows,this.cols)-1)continue;
          const options=[];
          for(const existing of entries){
            const newDirection=existing.direction==="right"?"down":"right";
            existing.cells.forEach(([er,ec],ei)=>{
              const shared=existing.answer[ei];
              tokens.forEach((token,ti)=>{if(token!==shared)return;
                const r=newDirection==="down"?er-ti:er,c=newDirection==="right"?ec-ti:ec;
                if(this.canPlace(board,tokens,r,c,newDirection,true))options.push({r,c,direction:newDirection});
              });
            });
          }
          for(const option of shuffle(options)){
            const entry=this.place(board,item,tokens,option.r,option.c,option.direction,"gen-"+(entries.length+1));
            if(entry){entries.push(entry);remaining.splice(wi,1);placed=true;break;}
          }
        }
        if(!placed)break;
      }
      return entries;
    }
    generate(wordBank,{category=null,title="Nová křížovka"}={}){
      const filtered=wordBank.filter(item=>(!category||item.category===category)&&item.clue&&tokenize(item.answer).length>=2);
      if(filtered.length<2)throw new Error("Pro zvolené téma není dostatek připravených hesel.");
      let best=[];
      for(let n=0;n<this.maxAttempts;n++){
        const shuffled=shuffle(filtered).sort((a,b)=>tokenize(b.answer).length-tokenize(a.answer).length);
        const seedPool=shuffled.slice(0,Math.min(5,shuffled.length));
        const seed=seedPool[n%seedPool.length];
        const entries=this.attempt([seed,...shuffle(shuffled.filter(x=>x.id!==seed.id))]);
        if(entries.length>best.length)best=entries;
        if(best.length>=this.targetEntries)break;
      }
      if(best.length<2)throw new Error("Nepodařilo se sestavit propojenou křížovku. Přidej další hesla nebo zvětši mřížku.");
      const grid=Array.from({length:this.rows},()=>Array(this.cols).fill("B"));
      best.forEach(entry=>{
        const [cr,cc]=entry.clueCell;grid[cr][cc]="C";
        entry.cells.forEach(([r,c])=>grid[r][c]="L");
      });
      // Oříznutí prázdných okrajů při zachování souřadnic.
      let minR=this.rows,minC=this.cols,maxR=0,maxC=0;
      grid.forEach((row,r)=>row.forEach((v,c)=>{if(v!=="B"){minR=Math.min(minR,r);minC=Math.min(minC,c);maxR=Math.max(maxR,r);maxC=Math.max(maxC,c);}}));
      const cells=grid.slice(minR,maxR+1).map(row=>row.slice(minC,maxC+1));
      const shifted=best.map(e=>({...e,clueCell:[e.clueCell[0]-minR,e.clueCell[1]-minC],cells:e.cells.map(([r,c])=>[r-minR,c-minC])}));
      return {id:"generated-"+Date.now(),title,rows:cells.length,cols:cells[0].length,cells,entries:shifted,generated:true};
    }
  }
  window.CrosswordGenerator=CrosswordGenerator;
  window.crosswordTokenize=tokenize;
})();