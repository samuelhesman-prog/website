// [letter, name, sound, as in, note]
const HEB=[
['א','Aleph','silent','a catch in the throat, or no sound','It carries whatever vowel is written with it.'],
['ב','Bet','b, or v without the dot','boy; vine','With a dot inside (בּ) it is b. Compare כ: Bet has a small tail at the lower right.'],
['ג','Gimel','g','girl','Always hard, never as in gem.'],
['ד','Dalet','d','door','Its top right corner is square. Resh (ר) is rounded.'],
['ה','He','h','hay','Usually silent at the end of a word. The left leg does not touch the top.'],
['ו','Vav','v','vine','Older pronunciation: w. It also helps write the vowels o and u.'],
['ז','Zayin','z','zeal','The head crosses both sides of the stem. Vav’s goes one way.'],
['ח','Het','ch, from the throat','Bach','Closed at the top left, where He (ה) has a gap.'],
['ט','Tet','t','toy','Open at the top, with the left side curled in or straight up.'],
['י','Yod','y','yes','The smallest letter. It also helps write the vowels i and e.'],
['כ','Kaf','k, or ch without the dot','king; Bach','With a dot inside (כּ) it is k.'],
['ך','Final Kaf','ch, as Kaf','Bach','Kaf at the end of a word. It drops below the line.',1],
['ל','Lamed','l','lion','The tallest letter: it rises above the line.'],
['מ','Mem','m','mother','Open at the lower left.'],
['ם','Final Mem','m','mother','Mem at the end of a word. Closed and square, where Samek (ס) is round.',1],
['נ','Nun','n','now','Narrower than Kaf (כ).'],
['ן','Final Nun','n','now','Nun at the end of a word. It drops below the line, unlike Vav (ו).',1],
['ס','Samek','s','sun','Closed and round.'],
['ע','Ayin','silent for most speakers','no sound, or a sound deep in the throat','Two arms that meet in a tail.'],
['פ','Pe','p, or f without the dot','pay; face','With a dot inside (פּ) it is p.'],
['ף','Final Pe','f, as Pe','face','Pe at the end of a word. It drops below the line.',1],
['צ','Tsade','ts','cats','Two arms on a bent stem. Ayin (ע) has no bend at the foot.'],
['ץ','Final Tsade','ts','cats','Tsade at the end of a word. It drops below the line.',1],
['ק','Qof','k','king','Its leg drops below the line.'],
['ר','Resh','r','run','Its corner is rounded. Dalet (ד) is square.'],
['שׂ','Sin','s','sun','The dot is on the left.'],
['שׁ','Shin','sh','shoe','The dot is on the right.'],
['ת','Tav','t','toy','The left leg ends in a small foot. Het (ח) has none.']];
const GRK=[
['Α α','Alpha','a','father','Can be long or short.'],['Β β','Beta','b','boy',''],['Γ γ','Gamma','g','girl','Before γ, κ, ξ or χ it sounds like ng: ἄγγελος, “ang-gelos”.'],
['Δ δ','Delta','d','door',''],['Ε ε','Epsilon','e, short','met','The long partner is eta (η).'],['Ζ ζ','Zeta','z, or dz inside a word','zeal; adze',''],
['Η η','Eta','ay, long','obey','It looks like an n, but it is a vowel.'],['Θ θ','Theta','th','thing',''],['Ι ι','Iota','i','pit; machine','Short or long. It can also be written small beneath a vowel: ᾳ, ῃ, ῳ.'],
['Κ κ','Kappa','k','king',''],['Λ λ','Lambda','l','lion',''],['Μ μ','Mu','m','mother',''],['Ν ν','Nu','n','now','It looks like a v, but it is n.'],
['Ξ ξ','Xi','x','fox',''],['Ο ο','Omicron','o, short','not','The long partner is omega (ω).'],['Π π','Pi','p','pay',''],
['Ρ ρ','Rho','r','run','It looks like a p, but it is r. At the start of a word it has a rough breathing: ῥ.'],['Σ σ ς','Sigma','s','sun','ς is written only at the end of a word.'],
['Τ τ','Tau','t','toy',''],['Υ υ','Upsilon','u','French u; many say “oo”','Round your lips for “oo” and say “ee”.'],['Φ φ','Phi','ph','phone',''],
['Χ χ','Chi','ch, from the throat','Bach','It looks like an x, but the x sound is xi (ξ).'],['Ψ ψ','Psi','ps','lips',''],['Ω ω','Omega','o, long','note','']];
const heb=Q.get('set')!=='greek',ALL=heb?HEB:GRK,set=heb?'hebrew':'greek',cls=heb?'he':'el',lang=heb?'he':'grc';root.dataset.set=set;document.getElementById('home').href='../back-room.html#'+set;
const $=i=>document.getElementById(i),half=Math.ceil(ALL.length/2);
$('ttl').textContent=heb?'Hebrew alphabet':'Greek alphabet';document.title=$('ttl').textContent+' · Sam Hesman';
$('lead').textContent=heb?'Look at the letter, say its name and sound, then turn the card over. Hebrew reads from right to left.':'Look at the letter, say its name and sound, then turn the card over. These are the classroom sounds most seminaries teach.';
let known=new Set(keep.get(set)||[]),mode='order',queue=[],cur=0;
const ways={order:['In order',()=>range(0,ALL.length)],back:['Second half first',()=>[...range(half,ALL.length),...range(0,half)]],mix:['Shuffle',()=>shuffle(range(0,ALL.length))]};
$('opts').innerHTML=Object.entries(ways).map(([k,[t]])=>`<button type="button" data-k="${k}">${t}</button>`).join('')+'<button type="button" id="reset">Start over</button>';
$('chart').innerHTML=ALL.map((l,i)=>`<button type="button" class="${cls}" lang="${lang}" data-i="${i}" aria-label="${l[1]}">${heb?l[0]:l[0].split(' ')[1]}</button>`).join('');
function deal(){queue=ways[mode][1]().filter(i=>!known.has(i));show()}
function show(){const c=$('card');c.classList.add('jump');c.classList.remove('flip');void c.offsetWidth;c.classList.remove('jump');
 document.querySelectorAll('#opts [data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===mode));
 const done=!queue.length;if(!done)cur=queue[0];const l=ALL[cur];$('big').className='big '+cls;$('big').lang=lang;$('big').textContent=done?'✓':l[0];$('big').style.fontSize=!heb&&!done?(innerWidth<821?'104px':'140px'):'';
 $('back').innerHTML=done?'<span class="name">You know them all</span><span class="as">Choose Start over to go again.</span>':`<span class="${cls}" lang="${lang}" style="font-size:64px;line-height:1.1">${l[0]}</span><span class="name">${l[1]}</span><span class="snd">${l[2]}</span><span class="as">${/sound|French/.test(l[3])?"":"as in: "}${l[3]}</span>${l[4]?`<span class="note">${l[4]}</span>`:''}`;
 c.setAttribute('aria-label',done?'All letters known':'Letter card. Press to turn it over.');$('again').disabled=$('got').disabled=done;
 [...$('chart').children].forEach((b,i)=>{b.classList.toggle('known',known.has(i));b.classList.toggle('now',!done&&i===cur)});
 $('count').textContent=`${known.size} of ${ALL.length} known. Your place is saved on this device.`}
$('card').onclick=()=>$('card').classList.toggle('flip');
$('again').onclick=()=>{queue.splice(Math.min(3,queue.length-1),0,queue.shift());show()};
$('got').onclick=()=>{known.add(queue.shift());keep.set(set,[...known]);show()};
$('opts').onclick=e=>{const k=e.target.dataset.k;if(k){mode=k;deal()}else if(e.target.id==='reset'){known.clear();keep.set(set,[]);deal()}};
$('chart').onclick=e=>{const i=+e.target.dataset.i;if(Number.isNaN(i))return;known.delete(i);queue=[i,...queue.filter(x=>x!==i)];show()};
addEventListener('keydown',e=>{if(e.target.closest('#opts,#chart,a'))return;if(e.key==='ArrowRight'&&queue.length)$('got').click();if(e.key==='ArrowLeft'&&queue.length)$('again').click()});
deal();
