'use strict';
const MONEY=[100,200,300,500,1000,2000,4000,8000,16000,25000,32000,50000,64000,100000,125000,175000,250000,350000,500000,1000000];
// One rung per correct answer. Teams share the 20 questions, so each ladder is sized to that team's turns and always tops out at $1,000,000.
const KEY='chopinMillionaire.v1';
const SUSPENSE_MS=1600;
const $=id=>document.getElementById(id);
const money=n=>'$'+n.toLocaleString('en-US');
let nTeams=2, S=null, pending=0, shown=-1, heard=4; // heard: how many answers the host has announced

// Cutscene scripts set the mood only, so they never give away an answer.
const INTRO=[
 {scene:'storm',kicker:'Tonight',title:'A storm is gathering',line:'Before we open “The Storm,” let us see what you remember.'},
 {scene:'twin',kicker:'The challenge',title:'Two stories. Twenty questions.',line:'Read closely. The right answer is usually hiding in the words themselves.'},
 {scene:'studio',kicker:'Live from the classroom',title:'Chopin Millionaire',line:'Lights up. Your seats are waiting.'}];
const ACTS={
 0:{scene:'window',kicker:'Round one',title:'The Story of an Hour',line:'An open window. A comfortable armchair. One hour.'},
 8:{scene:'parlor',kicker:'Round two',title:'The Kiss',line:'Drawn curtains, a low fire, and deep shadows.'},
 16:{scene:'twin',kicker:'Final round',title:'Side by Side',line:'Two women, two stories. What connects them?'}};
const OUTRO=[{scene:'storm',kicker:'Next',title:'“The Storm”',line:'Take Chopin’s ideas with you. The clouds are rolling in.'}];
const sceneFor=i=>i<8?'window':i<16?'parlor':'twin';

const turns=t=>Math.floor(20/S.teams.length)+(t<20%S.teams.length?1:0);
const rungs=t=>{const n=turns(t);return Array.from({length:n},(_,i)=>MONEY[Math.round((i+1)*20/n)-1]);};
const winnings=t=>S.teams[t].score?rungs(t)[S.teams[t].score-1]:0;
const teamName=t=>S.teams.length===1?'Class':'Team '+(t+1);

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));return d&&d.v===1&&d.i<20?d:null;}catch(e){return null;}}
function clearSave(){try{localStorage.removeItem(KEY);}catch(e){}}

function restart(el,cls){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);}
function cancelSuspense(){clearTimeout(pending);pending=0;$('game').classList.remove('suspense');FX.tension(0);}
function show(id){
  cancelSuspense();Host.stop();
  ['splash','start','game','end'].forEach(x=>$(x).hidden=x!==id);
  document.body.dataset.view=id;
  $('banner').classList.remove('go');$('prize').classList.remove('go');
  FX.clear();
  scrollTo(0,0);
}
function panel(id){
  ['menuMain','menuTeams','menuHow','menuSet'].forEach(x=>$(x).hidden=x!==id);
  const f=$(id).querySelector('button:not([hidden])');if(f)f.focus({preventScroll:true});
}
function menu(){
  FX.abort();show('start');FX.setScene('studio');$('resume').hidden=!load();
  $('toTeams').classList.toggle('primary',!load());teamButtons();panel('menuMain');
}
function teamButtons(){
  $('count').innerHTML='';
  [1,2,3,4].forEach(n=>{const b=document.createElement('button');b.textContent=n===1?'Whole class':n+' teams';
    b.setAttribute('aria-pressed',n===nTeams);b.onclick=()=>{nTeams=n;FX.sfx('select');teamButtons();$('count').children[n-1].focus();};$('count').append(b);});
}
function intro(){show('start');FX.play(INTRO,menu);}
function start(){
  if(load()&&!confirm('Start over? The saved game will be erased.'))return;
  S={v:1,i:0,teams:Array.from({length:nTeams},()=>({score:0,used:{}})),
     order:QUESTIONS.map(()=>shuffle([0,1,2,3])),pick:null,locked:false,done:false,out:[],help:'',missed:[]};
  save();enterQuestion(true);
}
// Shows the round cutscene when a new round begins, then the question board.
function enterQuestion(withAct){
  const go=()=>{show('game');FX.setScene(sceneFor(S.i));shown=-1;heard=S.done?4:0;render();if(!S.done)hostReads();else Host.say('Here’s how that one went.');
    if(S.teams.length>1&&!S.done){$('banner').textContent=teamName(S.i%S.teams.length)+'’s turn';restart($('banner'),'go');}};
  if(withAct&&ACTS[S.i]){show('game');heard=0;render();FX.play([ACTS[S.i]],go);}else go();
}

function hostReads(){
  const i=S.i;
  Host.read(i,S.order[i],()=>FX.set.host,pos=>{
    heard=pos+1;const b=$('answers').children[pos];b.classList.remove('unsaid');b.classList.add('pop');FX.sfx('pop');
  },()=>{heard=4;render();});
}
function render(){
  const q=QUESTIONS[S.i], t=S.i%S.teams.length, team=S.teams[t], order=S.order[S.i], fresh=shown!==S.i;
  shown=S.i;
  $('teams').innerHTML=S.teams.map((x,n)=>`<span class="team${n===t?' on':''}"${n===t?' aria-current="true"':''}>${teamName(n)}: ${money(winnings(n))}</span>`).join('');
  $('progress').innerHTML=QUESTIONS.map((_,i)=>`<i class="${i<S.i||(i===S.i&&S.done)?(S.missed.includes(i)?'miss':'hit'):i===S.i?'cur':''}"></i>`).join('');
  $('meta').textContent=`Question ${S.i+1} of 20 · ${q.s} · ${S.teams.length>1?teamName(t)+'’s turn':'Class answers'}`;
  $('quote').hidden=!q.text;$('quote').textContent=q.text?(q.text.startsWith('“')?q.text:'“'+q.text+'”'):'';
  $('question').textContent=q.q;
  const focused=[...$('answers').children].indexOf(document.activeElement);
  $('answers').innerHTML='';
  order.forEach((ai,pos)=>{
    const b=document.createElement('button'), letter='ABCD'[pos];
    b.innerHTML=`<b>${letter}</b><span></span>`;b.lastChild.textContent=q.a[ai];
    if(S.out.includes(ai)){b.className='out';b.disabled=true;}
    else if(S.done){b.disabled=true;
      if(ai===0){b.className='right';b.firstChild.textContent='✓ '+letter;}
      else if(ai===S.pick){b.className='wrong';b.firstChild.textContent='✗ '+letter;}
      else b.className='faded';}
    else{if(ai===S.pick)b.className='picked';b.disabled=S.locked;b.setAttribute('aria-pressed',ai===S.pick);b.onclick=()=>choose(ai);b.onmouseenter=()=>FX.sfx('hover');}
    if(pos>=heard){b.classList.add('unsaid');b.disabled=true;}
    $('answers').append(b);
  });
  if(focused>=0&&!S.locked)$('answers').children[focused].focus({preventScroll:true});
  // entrance animation only when a new question appears
  $('card').classList.remove('enter');
  if(fresh){restart($('card'),'enter');$('game').classList.remove('revealed','cut');}
  const note=$('note');note.hidden=!(S.done||S.help);
  if(S.done){note.innerHTML=`<strong></strong> <span></span>`;
    note.firstChild.textContent=S.pick===0?'Correct!':'Not quite.';note.lastElementChild.textContent=q.why;
    if(q.talk){const e=document.createElement('em');e.textContent='Think about it: '+q.talk;note.append(e);}}
  else note.textContent=S.help;
  ['fifty','ask','clue'].forEach(id=>{$(id).disabled=heard<4||S.done||S.locked||!!team.used[id];$(id).title=team.used[id]?'Already used by this team':'';});
  const m=$('main');
  m.textContent=pending?'Revealing…':S.done?(S.i===19?'See results':'Next question'):S.locked?'Final answer! Reveal':'Lock it in';
  m.disabled=!!pending||(!S.done&&S.pick===null);
  $('back').hidden=!S.locked||S.done||!!pending;
  const own=rungs(t), at=S.done?team.score-(S.pick===0?1:0):team.score;
  $('ladder').innerHTML=own.map((v,n)=>`<li class="${n===at?'now':n<at?'done':''}${(n+1)%5===0||n===own.length-1?' big':''}"><span>${n+1}</span><span>${money(v)}</span></li>`).join('');
}

function choose(ai){if(heard<4||pending||S.done||S.locked||S.out.includes(ai))return;S.pick=ai;$('game').classList.remove('cut');FX.sfx('select');save();render();}
function advance(){
  if(pending||heard<4)return;
  if(!S.done){
    if(S.pick===null)return;
    if(!S.locked){S.locked=true;$('game').classList.remove('cut');FX.sfx('lock');FX.tension(.6);save();render();return;}
    if(!FX.set.motion)return reveal();
    // A short drumroll before the answer is shown.
    pending=setTimeout(reveal,SUSPENSE_MS);$('game').classList.add('suspense');FX.tension(1);FX.sfx('suspense');render();
  }else if(S.i===19){clearSave();show('end');FX.play(OUTRO,finish);}
  else{Object.assign(S,{i:S.i+1,pick:null,locked:false,done:false,out:[],help:''});save();scrollTo(0,0);enterQuestion(true);}
}
function reveal(){
  cancelSuspense();
  S.done=true;const t=S.i%S.teams.length;
  Host.say(S.pick===0?'That’s correct!':'Not this time.');
  $('game').classList.add('revealed');
  if(S.pick===0){
    S.teams[t].score++;FX.sfx('right');FX.burst(150);FX.cheer();
    $('prize').textContent=money(winnings(t));restart($('prize'),'go');
  }else{S.missed.push(S.i);FX.sfx('wrong');FX.shake();}
  save();render();
  $('note').scrollIntoView({block:'nearest'});
}
function lifeline(kind){
  const team=S.teams[S.i%S.teams.length];
  if(heard<4||pending||S.done||S.locked||team.used[kind])return;
  team.used[kind]=true;
  let msg;
  if(kind==='fifty'){S.out=shuffle([1,2,3]).slice(0,2);if(S.out.includes(S.pick))S.pick=null;$('game').classList.add('cut');msg='50:50: two wrong answers removed.';}
  else if(kind==='ask'){$('game').classList.remove('cut');msg='Ask the Class: everyone votes by holding up 1 finger for A, 2 for B, 3 for C, or 4 for D. The team still decides.';}
  else{$('game').classList.remove('cut');msg='Clue: '+QUESTIONS[S.i].clue;}
  FX.sfx('life');
  S.help=S.help?S.help+' '+msg:msg;save();render();
}
function finish(){
  show('end');FX.setScene('studio');
  const rank=S.teams.map((x,n)=>({n,s:x.score,of:turns(n),w:winnings(n)})).sort((a,b)=>b.s/b.of-a.s/a.of);
  const best=rank[0].s/rank[0].of, top=rank.filter(r=>r.s/r.of===best);
  const title=S.teams.length===1?`${rank[0].s} of 20 correct`:best===0?'Chopin wins this round':top.length>1?'It’s a tie!':teamName(top[0].n)+' wins!';
  $('end').innerHTML=`<h1 class="foil">${title}</h1>
  <div class="podium">${rank.map((r,k)=>{const first=best>0&&r.s/r.of===best;return `<div class="step${first?' first':''}" style="min-height:${100+Math.round(70*r.s/r.of)}px;animation-delay:${.2+k*.18}s"><span>${first?'★ ':''}${teamName(r.n)}</span><strong>${money(r.w)}</strong><small>${r.s} / ${r.of} correct</small></div>`;}).join('')}</div>
  ${S.teams.length===3?'<p class="tag"><small>Teams had different numbers of turns, so the winner is decided by share of questions correct.</small></p>':''}
  <div class="sheet"><h2>Before we read “The Storm”</h2><ul><li>Which idea showed up in both stories: freedom, marriage, hidden desire, or irony?</li><li>Judging by the title, what might the weather have to do with a character’s feelings?</li><li>Predict one thing a Chopin character might want but not say aloud.</li></ul></div>
  ${S.missed.length?`<details><summary>Review ${S.missed.length} missed question${S.missed.length>1?'s':''}</summary><ul>${S.missed.map(i=>`<li><strong>${i+1}. ${QUESTIONS[i].q}</strong><br>Answer: ${QUESTIONS[i].a[0]}<br>${QUESTIONS[i].why}</li>`).join('')}</ul></details>`:'<p class="tag">No missed questions. Impressive!</p>'}
  <div class="row"><button class="primary" id="again">Back to menu</button></div>`;
  $('again').onclick=menu;FX.sfx('fanfare');if(best>0)FX.cheer();
  if(best>0){FX.burst(160,innerWidth*.25,innerHeight*.5);FX.burst(160,innerWidth*.75,innerHeight*.5);}
}
function fullscreen(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});}
function applySettings(){
  const s=FX.set;
  document.querySelectorAll('[data-set]').forEach(b=>{const on=s[b.dataset.set];b.textContent=on?'On':'Off';b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',b.parentNode.firstChild.textContent+': '+b.textContent);});
  $('sound').textContent='Sound: '+(s.sfx||s.music||s.host?'on':'off');
  Host.audio.muted=!s.host;
  document.body.classList.toggle('still',!s.motion);
  FX.saveSet();FX.music();
}

$('splash').onclick=()=>{FX.unlock();intro();};
$('toTeams').onclick=()=>{FX.sfx('select');panel('menuTeams');};
$('toHow').onclick=()=>{FX.sfx('select');panel('menuHow');};
$('toSet').onclick=()=>{FX.sfx('select');panel('menuSet');};
$('replay').onclick=intro;
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{FX.sfx('select');panel('menuMain');});
document.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{FX.set[b.dataset.set]=!FX.set[b.dataset.set];applySettings();FX.sfx('select');});
document.querySelectorAll('.fullBtn').forEach(b=>b.onclick=fullscreen);
$('go').onclick=start;
$('resume').onclick=()=>{S=load();if(S){S.missed=S.missed||[];enterQuestion(false);}};
$('main').onclick=advance;
$('back').onclick=()=>{if(pending)return;S.locked=false;FX.tension(0);save();render();};
['fifty','ask','clue'].forEach(k=>$(k).onclick=()=>lifeline(k));
$('quit').onclick=menu;
$('sound').onclick=()=>{const on=!(FX.set.sfx||FX.set.music||FX.set.host);FX.set.sfx=FX.set.music=FX.set.host=on;applySettings();};
$('cine').onclick=e=>{if(e.target.closest('#cineSkip'))FX.end();else FX.next();};
addEventListener('pointerdown',()=>FX.unlock());
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||['Tab','Shift'].includes(e.key))return;
  const k=e.key.toLowerCase(), f=document.activeElement;
  FX.unlock();
  if(e.repeat){if(k==='enter'||k===' ')e.preventDefault();return;}
  if(k==='f')return fullscreen();
  if(FX.cine.on){
    if(k==='escape'){e.preventDefault();FX.end();}
    else if((k==='enter'||k===' ')&&f.id!=='cineSkip'){e.preventDefault();FX.next();}
    else if(k==='arrowright')FX.next();
    return;
  }
  if(!$('splash').hidden){e.preventDefault();return intro();}
  if(!$('start').hidden){if(k==='escape')panel('menuMain');return;}
  if($('game').hidden)return;
  const pos='abcd'.indexOf(k);
  if(k.length===1&&pos>=0)choose(S.order[S.i][pos]);
  else if(k==='enter'){
    // A focused button (an answer or a utility) keeps its own Enter behaviour.
    if(f.tagName==='BUTTON'&&f.id!=='main')return;
    e.preventDefault();advance();
  }
});
// Mouse clicks should not leave focus on a button, so Enter keeps driving the game.
addEventListener('click',e=>{if(e.detail&&e.target.closest('#game button,#cine button'))document.activeElement.blur();});
applySettings();show('splash');FX.setScene('storm');
