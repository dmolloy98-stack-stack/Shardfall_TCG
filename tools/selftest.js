// Self-test for the rules: plays many automatic games and reports anything broken.
//   node tools/selftest.js . ai 4        every starter deck against every other, 4 games each,
//                                        with the computer playing both sides
//   node tools/selftest.js . rand 1000   1000 games of random legal moves, which reach odd
//                                        situations the computer avoids
// It reports crashes, games that never end, characters left on the table with no health,
// and other broken states. "problems": {} means it found none.
// The same seeds always replay the same games, so add a file name as a last argument to
// save one line per game, run it again after a change, and compare the two files: if they
// match, the change did not alter how the game plays.
// SELFTEST_DECK=<DeckID> plays only the games where that deck goes first (tools/winrates.js uses it
// to play the decks side by side); each game is still the same game.
// SELFTEST_SPREAD=1 gives every game its own seed, spread over all possible seeds. tools/winrates.js
// uses it: the usual seeds sit close together and repeat between pairings, which is fine for finding
// broken rules and for the fingerprints, but gives misleading win rates.
// SELFTEST_FACTS=<file> also writes one line of JSON per ai game for tools/winrates.js: both healths at
// the start of every turn, the cards each player played, and the cards left in each hand at the end.
// SELFTEST_CARELESS=1 makes one side careless, the first player in one game and the second in the next:
// 4 times in 10 it plays any useful card instead of the best one, or attacks with a random half of its
// characters. Neither changes the normal games or their fingerprints.
const fs=require('fs');const dir=process.argv[2];const mode=process.argv[3]||'ai';const N=+process.argv[4]||6;
eval(require(require('path').join(__dirname, 'rules-code'))(dir, ['champions', 'ai']) + `
const decks=DATA.deckOrder.filter(id=>DATA.decks[id].isPlayable);
let seedR=1; const rnd=()=>{seedR=(seedR*16807)%2147483647;return (seedR-1)/2147483646;}; const pick=a=>a[Math.floor(rnd()*a.length)];
const SPREAD=${process.env.SELFTEST_SPREAD==='1'};
const problems={}; const note=(k,d)=>{ (problems[k]=problems[k]||[]).length<3 && problems[k].push(d); problems[k].n=(problems[k].n||0)+1; };
function check(tag){
  for(const p of S.players){
    if(!(p.mana>=0)) note("negative or NaN mana",tag);
    if(p.hand.length>RULES.maxHand) note("hand over limit",tag);
    if(!Number.isFinite(p.health)) note("NaN health",tag);
    for(const c of p.field.chars){ const r=rawStats(c); if(!Number.isFinite(r.a)||!Number.isFinite(r.h)) note("NaN stats "+c.name,tag);
      if(c.owner!==p.idx) note("owner mismatch "+c.name,tag);
      if(r.h<=0 && !S.pending && !S.over) note("dead character still on field: "+c.name,tag); }
    const uids=[...p.hand,...p.deck,...p.grave,...p.field.chars,...p.field.areas,...p.field.equips].map(c=>c.uid);
  }
  const all=S.players.flatMap(p=>[...p.hand,...p.deck,...p.field.chars,...p.field.areas,...p.field.equips]).map(c=>c.uid);
  if(new Set(all).size!==all.length) note("duplicate card uid in play",tag);
  if(S.queue.length && !S.pending) note("queued choice with nothing pending",tag);
}
const hash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h;};
const fp=[];
const FACTS=${JSON.stringify(process.env.SELFTEST_FACTS||'')}, facts=[], CARELESS=${process.env.SELFTEST_CARELESS==='1'};
let careless=-1;   // the careless side in this game, or -1
if(CARELESS){
  const bestPlay=aiPlanSetup, bestAttack=aiPlanAttack;
  aiPlanSetup=()=>{ if(S.active!==careless||rnd()>=0.4) return bestPlay(); const o=aiSetupActions(); return o.length?pick(o):null; };
  aiPlanAttack=()=>{ if(S.active!==careless||rnd()>=0.4) return bestAttack(); const l=active().field.chars.filter(canAttack).filter(()=>rnd()<0.5).map(c=>({uid:c.uid})); return l.length?l:null; };
}
// Every finished game is also written down as a move list (see "The front door for moves" in
// js/engine.js), turned into text and back, and replayed from the start. The replay must end in
// exactly the same position, or the move list is missing something.
const stateKey=()=>JSON.stringify(S,(k,v)=>k==="isAI"?undefined:v);
function replayCheck(tag){
  const want=stateKey(), rec=JSON.parse(JSON.stringify(matchRecord())), saved=S, keep=listeners; listeners=[];
  try{ replayMatch(rec); if(stateKey()!==want) note("replay ends somewhere else",tag); }catch(e){ note("REPLAY "+e.message,tag); }
  S=saved; listeners=keep;
}
if("${mode}"==="ai"){
  for(const a of decks)for(const b of decks)for(let g=0;g<${N};g++){ if(${JSON.stringify(process.env.SELFTEST_DECK||'')}&&a!==${JSON.stringify(process.env.SELFTEST_DECK||'')}) continue;
    const seed=SPREAD?Math.imul(1+(g*decks.length+decks.indexOf(a))*decks.length+decks.indexOf(b),2654435761)>>>0:1000+g*7+decks.indexOf(a)*100+decks.indexOf(b)*10;
    const fullLog=[], played=[{},{}], healths=[]; listeners=[]; onGameEvent((t,d)=>{ if(t==="log") fullLog.push(d.msg); if(t==="play"&&d.card) played[d.player][d.card.id]=1; });
    if(CARELESS){ careless=g%2; seedR=seed%2147483646+1; }
    newGame({deckId:a,opponentDeckId:b,mode:'ai',seed}); S.players[0].isAI=true;
    let steps=0; try{ while(!S.over&&steps<6000){if(FACTS&&healths.length<S.round) healths.push(S.players.map(p=>p.health)); aiStep();steps++;check(a+" v "+b+" seed "+seed);} }catch(e){ note("CRASH "+e.message,a+" v "+b+" seed "+seed+" "+(e.stack||"").split("\\n")[1]); }
    if(!S.over) note("game never ended",a+" v "+b+" seed "+seed);
    fp.push([a,b,seed,S.winner,S.round,S.players[0].health,S.players[1].health,steps,hash(fullLog.join("|"))].join(","));
    if(FACTS) facts.push(JSON.stringify({a,b,winner:S.winner,careless,healths,played:played.map(Object.keys),left:S.players.map(p=>p.hand.map(c=>c.id))}));
    replayCheck(a+" v "+b+" seed "+seed);
  }
} else {
  for(let g=0;g<${N};g++){
    seedR=g+1; const a=pick(decks), b=pick(decks); const seed=5000+g; const trail=[];
    newGame({deckId:a,opponentDeckId:b,mode:'hotseat',seed});
    let steps=0;
    try{ while(!S.over&&steps<1500){ steps++;
      const p=active(); const pd=S.pending; let did;
      if(pd){
        if(pd.kind==="target"){ const ts=validTargets(pendingEffect(pd),{card:pd.source,owner:S.players[pd.owner],spell:pd.spell});
          if(ts.length&&rnd()<0.85){ const t=pick(ts); did="target "+pd.source.name; if(!move("target",t.isPlayer?t:{uid:t.uid})) note("valid target refused: "+pd.source.name,"seed "+seed); }
          else { did="cancel "+pd.source.name; if(!move("cancel")){ if(!ts.length){ note("STUCK: required target with no valid targets: "+pd.source.name,"seed "+seed); break; } } } }
        else if(pd.kind==="block"){ const pairs=[]; const foes=S.combat.attackers.map(x=>x.uid);
          for(const b of S.players[pd.owner].field.chars) if(canBlock(b)&&rnd()<0.6) pairs.push([b.uid,pick(foes)]);
          if(rnd()<0.1) pairs.push([pick(S.players[pd.owner].field.chars).uid,pick(foes)]);   // sometimes a broken block, which must be refused
          did="block "+pairs.length; if(!move("block",pairs)){ did+=" refused"; if(!move("block",[])) { note("STUCK: empty block refused","seed "+seed); break; } } }
        else { const k=Math.floor(rnd()*((pd.pick||1)+1)); const picks=pd.cards.slice().sort(()=>rnd()-0.5).slice(0,pd.required?Math.max(1,k):k).map(c=>c.uid);
          const opt=pd.options?pick(pd.options).id:"ok"; did="choice "+pd.resolve; move("choose",picks,opt); }
      } else if(S.phase===PHASE.DRAW){ did="draw"; move("draw"); }
      else { const r=rnd();
        if(S.phase===PHASE.SETUP||S.phase===PHASE.BATTLE){
          const opts=[];
          for(const c of p.hand) if(canPlay(c,p)){ if(c.type==="Equipment"){ for(const t of p.field.chars) opts.push(["equip "+c.name,()=>move("play",c.uid,{target:{uid:t.uid}})]); opts.push(["store "+c.name,()=>move("play",c.uid,{toField:true})]); } else opts.push(["play "+c.name,()=>move("play",c.uid)]); }
          for(const e of p.field.equips) if(canAttachFromField(e,p)) for(const t of p.field.chars) opts.push(["attach "+e.name,()=>move("attach",e.uid,t.uid)]);
          for(const ar of p.field.areas) if(canActivateArea(ar,p)) opts.push(["activate "+ar.name,()=>move("area",ar.uid)]);
          if(p.manaToken) opts.push(["token",()=>move("token")]);
          { const m=p.field.chars.find(canSquash); if(m) opts.push(["squash",()=>move("squash",m.uid)]); }
          if(canPayDraw(p)) opts.push(["extra card",()=>move("payDraw")]);
          if(S.phase===PHASE.BATTLE){ const ready=p.field.chars.filter(canAttack);
            if(ready.length) opts.push(["declare",()=>{ const list=ready.filter(()=>rnd()<0.7).map(c=>{ const x={uid:c.uid}; if(S.shard&&rnd()<0.4) x.at="shard"; if(skillNow(c,"Challenge")&&opponent().field.chars.length&&rnd()<0.6) x.pull=pick(opponent().field.chars).uid; return x; }); return list.length?move("declare",list):false; }]);
            for(const c of p.field.chars) if(canUseBlade(c)) opts.push(["blade",()=>move("blade",c.uid)]); }
          if(opts.length&&r<0.8){ const o=pick(opts); did=o[0]; o[1](); }
          else if(r<0.93){ did="advance"; move("next"); } else { did="endTurn"; move("end"); }
        } else { did="endTurn"; move("end"); }
      }
      trail.push(did); check("random seed "+seed+" after: "+trail.slice(-3).join(" > "));
    } }catch(e){ note("CRASH "+e.message,"random seed "+seed+" after: "+trail.slice(-4).join(" > ")+" @"+(e.stack||"").split("\\n")[1].trim()); }
    fp.push([seed,S.winner,S.round,steps].join(","));
    replayCheck("random seed "+seed);
  }
}
const keys=Object.keys(problems);
console.log(JSON.stringify({games:fp.length,fingerprint:hash(fp.join(";")),problems:Object.fromEntries(keys.map(k=>[k+" x"+problems[k].n,problems[k].slice(0,2)]))},null,1));
if(process.argv[5]) fs.writeFileSync(process.argv[5],fp.join("\\n"));
if(FACTS) fs.writeFileSync(FACTS,facts.join("\\n"));
`);
