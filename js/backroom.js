/* The back room: flashcards and a parsing drill for Romans 12:20.
   To add a card, add a line to DECK. To add a drill question, add a line to DRILL
   ("ok" is the number of the right answer, counting from 0). */
(function () {
  'use strict';
  var DECK = [
    { g: 'ἐχθρός', full: 'ἐχθρός, -ά, -όν', gloss: 'enemy', note: 'Adjective, often used as a noun' },
    { g: 'πεινάω', full: 'πεινάω', gloss: 'I hunger', note: 'Contract verb' },
    { g: 'ψωμίζω', full: 'ψωμίζω', gloss: 'I feed', note: 'Literally: give bits of food' },
    { g: 'διψάω', full: 'διψάω', gloss: 'I thirst', note: 'Contract verb' },
    { g: 'ποτίζω', full: 'ποτίζω', gloss: 'I give to drink', note: 'Compare πίνω, drink' },
    { g: 'ποιέω', full: 'ποιέω', gloss: 'I do, make', note: 'Very common contract verb' },
    { g: 'ἄνθραξ', full: 'ἄνθραξ, -ακος, ὁ', gloss: 'burning coal', note: 'Occurs once in the NT' },
    { g: 'πῦρ', full: 'πῦρ, πυρός, τό', gloss: 'fire', note: 'Third declension' },
    { g: 'σωρεύω', full: 'σωρεύω', gloss: 'I heap up', note: 'Also in 2 Timothy 3:6' },
    { g: 'κεφαλή', full: 'κεφαλή, -ῆς, ἡ', gloss: 'head', note: 'First declension' }
  ];
  var DRILL = [
    { form: 'σωρεύσεις', lex: 'σωρεύω', ok: 1, opts: ['Pres. act. ind. 2nd sg.', 'Fut. act. ind. 2nd sg.', 'Aor. act. subj. 2nd sg.', 'Fut. mid. ind. 2nd sg.'] },
    { form: 'ψώμιζε', lex: 'ψωμίζω', ok: 2, opts: ['Impf. act. ind. 3rd sg.', 'Pres. act. ind. 3rd sg.', 'Pres. act. impv. 2nd sg.', 'Aor. act. impv. 2nd sg.'] },
    { form: 'ποιῶν', lex: 'ποιέω', ok: 0, opts: ['Pres. act. ptc. nom. sg. masc.', 'Pres. act. ptc. gen. pl.', 'Fut. act. ptc. nom. sg. masc.', 'Pres. act. subj. 1st sg.'] },
    { form: 'πεινᾷ', lex: 'πεινάω', ok: 3, opts: ['Pres. act. impv. 2nd sg.', 'Pres. act. ind. 2nd sg.', 'Aor. act. subj. 3rd sg.', 'Pres. act. subj. 3rd sg.'] }
  ];
  var COLORS = ['#E0A526', '#F2B8A2', '#9FD3C7', '#D9C6E8', '#F4E4B8'];
  var KEY = 'backroom-rom12-known';
  var $ = function (id) { return document.getElementById(id); };

  /* Tabs */
  var tabs = { cards: $('tab-cards'), parse: $('tab-parse') };
  function show(which) {
    tabs.cards.setAttribute('aria-selected', which === 'cards'); tabs.parse.setAttribute('aria-selected', which === 'parse');
    $('panel-cards').hidden = which !== 'cards'; $('panel-parse').hidden = which !== 'parse';
  }
  tabs.cards.addEventListener('click', function () { show('cards'); });
  tabs.parse.addEventListener('click', function () { show('parse'); });

  /* Flashcards (known cards are remembered on this device) */
  var i = 0, flipped = false, known = [];
  try { known = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { known = []; }
  document.querySelectorAll('.deck-size').forEach(function (n) { n.textContent = DECK.length; });
  function drawCard() {
    var c = DECK[i];
    $('c-g').textContent = c.g; $('c-gloss').textContent = c.gloss; $('c-full').textContent = c.full; $('c-note').textContent = c.note;
    $('card-front').hidden = flipped; $('card-back').hidden = !flipped;
    $('card').style.background = COLORS[i % COLORS.length];
    $('known-count').textContent = known.length; $('pos').textContent = i + 1;
    $('bar').style.width = (known.length / DECK.length * 100) + '%';
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(known)); } catch (e) {} }
  function advance(mark) {
    if (mark && known.indexOf(i) < 0) { known.push(i); save(); }
    i = (i + 1) % DECK.length; flipped = false; drawCard();
  }
  $('card').addEventListener('click', function () { flipped = !flipped; drawCard(); });
  $('again').addEventListener('click', function () { advance(false); });
  $('known').addEventListener('click', function () { advance(true); });
  $('reset').addEventListener('click', function () { known = []; save(); i = 0; flipped = false; drawCard(); });
  drawCard();

  /* Parsing drill */
  var q = 0, picked = null, score = 0;
  $('qtotal').textContent = DRILL.length;
  function drawQ() {
    var d = DRILL[q];
    $('qnum').textContent = q + 1; $('score').textContent = score;
    $('q-form').textContent = d.form; $('q-lex').textContent = d.lex;
    $('opts').innerHTML = '';
    d.opts.forEach(function (label, j) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'opt'; b.textContent = label;
      if (picked !== null && j === d.ok) b.classList.add('right');
      else if (picked === j) b.classList.add('wrong');
      b.addEventListener('click', function () {
        if (picked !== null) return;
        picked = j; if (j === d.ok) score++;
        drawQ(); $('next').focus();
      });
      $('opts').appendChild(b);
    });
    $('answered').hidden = picked === null;
    $('verdict').textContent = picked === null ? '' : (picked === d.ok ? 'Right. Paul would be proud.' : 'Not quite. The green one is right.');
  }
  $('next').addEventListener('click', function () {
    if (q === DRILL.length - 1) { q = 0; score = 0; } else { q++; }
    picked = null; drawQ();
  });
  drawQ();

  /* Class codes come later; for now, be honest about it. */
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('code').value.trim();
    $('code-msg').textContent = v ? 'Class codes aren’t switched on yet. For now, everyone practises Romans 12:20.' : '';
  });
})();
