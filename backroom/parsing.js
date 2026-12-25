// VERBS comes from verbs.js. Each time a verb comes round again, the next of its three forms is shown.
let seen=keep.get('parsing.seen')||{};
const V=VERBS.map(([lem,gloss,n,forms],i)=>({n:i+1,lem,gloss,times:n,forms,get now(){return forms[(seen[lem]||0)%forms.length]}}));
const F={Tense:['present','imperfect','future','aorist','perfect','pluperfect'],Voice:['active','middle','passive'],Mood:['indicative','subjunctive','optative','imperative','infinitive','participle'],Person:['1st','2nd','3rd'],Case:['nominative','genitive','dative','accusative','vocative'],Gender:['masculine','feminine','neuter'],Number:['singular','plural']};
const $=i=>document.getElementById(i);let mode='order',queue=[],pick={},checked=false,done=0,right=0;
const need=()=>pick.Mood==='participle'?['Tense','Voice','Mood','Case','Gender','Number']:pick.Mood==='infinitive'?['Tense','Voice','Mood']:['Tense','Voice','Mood','Person','Number'];
function deal(m,from){mode=m;const a=range(0,V.length),h=V.findIndex(v=>v.n>50);let q=m==='back'?[...a.slice(h),...a.slice(0,h)]:m==='mix'?shuffle(a):a;
 if(m==='from'){const s=V.findIndex(v=>v.n>=from),k=s<0?V.length-1:s;q=[...a.slice(k),...a.slice(0,k)]}queue=q;done=right=0;next()}
function next(){pick={};checked=false;$('say').textContent='';$('check').textContent='Check';$('skip').hidden=false;
 document.querySelectorAll('#opts [data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===mode));$('bar').style.width=100*done/V.length+'%';
 if(!queue.length){$('num').textContent='Finished';$('form').textContent='τέλος';$('verse').textContent='';$('lex').textContent=`You got ${right} of ${V.length} right the first time. Go again for new forms of the same verbs.`;$('work').hidden=true;return}
 $('work').hidden=false;const v=V[queue[0]],f=v.now;$('num').textContent=`Verb ${v.n} of ${V.length} · ${v.times.toLocaleString('en-US')} times in the New Testament`;$('form').textContent=f[0];$('verse').innerHTML=f[1].replace(/\*(.+?)\*/,'<mark>$1</mark>');$('lex').innerHTML=`${f[2]} · from <span class="el" lang="grc">${v.lem}</span>, ${v.gloss}`;
 if(mode!=='mix'){$('from').value=v.n;keep.set('parsing',v.n)}draw()}
function draw(ok){const ans=queue.length?V[queue[0]].now[3].split(' '):[];$('picks').innerHTML=need().map(f=>`<fieldset class="pick"><legend>${f}</legend><div>${F[f].map(o=>{const on=pick[f]===o,c=!checked?'':ok&&on?'right':ans.includes(o)&&!ok?'right':on?'wrong':'';return`<button type="button" data-f="${f}" data-o="${o}" class="${c}" aria-pressed="${on}" ${checked?'disabled':''}>${o}</button>`}).join('')}</div></fieldset>`).join('')}
$('picks').onclick=e=>{const{f,o}=e.target.dataset;if(!f||checked)return;pick[f]=o;draw();$('picks').querySelector(`[data-o="${o}"]`)?.focus();$('say').textContent=''};
$('check').onclick=()=>{if(checked){next();return}const miss=need().filter(f=>!pick[f]);if(miss.length){$('say').textContent='Still to choose: '+miss.join(', ').toLowerCase()+'.';return}
 const v=V[queue[0]],f=v.now,a=f[3],said=need().map(x=>pick[x]).join(' '),same=s=>s.replace(/ (middle|passive) /,' m/p ');
 // the middle and passive look alike outside the aorist and future, so either is right there
 const twin=/^(present|imperfect|perfect|pluperfect) (middle|passive)/.test(a)&&same(said)===same(a)&&said!==a,other=f[5]&&said===a.replace(/^\S+/,f[5]);
 const ok=said===a||twin||other;checked=true;const mine={...pick};pick.Mood=a.split(' ')[2];draw(ok);pick=mine;
 $('say').textContent=ok?(twin?`Correct. Middle and passive look the same here; it is tagged ${a}.`:other?`Correct. It is also parsed as ${a}.`:`Correct: ${a}.`):(f[4].includes(said)?`Good eye: this form can be ${said}, but in this verse it is ${a}.`:`It is ${a}.`)+' This one will come back at the end.';
 const q=queue.shift();if(ok){done++;if(!v.missed)right++;seen[v.lem]=(seen[v.lem]||0)+1;keep.set('parsing.seen',seen)}else{v.missed=1;queue.push(q)}
 $('skip').hidden=true;$('check').textContent='Next verb';$('bar').style.width=100*done/V.length+'%'};
$('skip').onclick=()=>{queue.push(queue.shift());next()};
$('opts').onclick=e=>{const k=e.target.dataset.k;if(k){$('work').hidden=false;V.forEach(v=>delete v.missed);deal(k)}};
$('from').onchange=e=>deal('from',Math.min(100,Math.max(1,+e.target.value||1)));
const last=keep.get('parsing');last>1?deal('from',last):deal('order');
