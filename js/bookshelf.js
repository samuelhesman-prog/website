/* Bookshelf: builds both shelves from data/books.js.
   Rows drift sideways (see site.js), "See all" opens a 4-wide gallery,
   and the ↻ button flips a cover to show the review. */
(function () {
  'use strict';
  var FRAME = { coral: ['#FF7A59', '#6B3325'], sky: ['#6CC4E8', '#2D5261'], gold: ['#F2C14E', '#655120'], mint: ['#7FD1AE', '#355749'] };
  var ORDER = ['coral', 'sky', 'gold', 'mint'];
  var NOT_YET = 'Not read yet. Ask me again in a month.';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function card(b, i) {
    var c = FRAME[b.color] || FRAME[ORDER[i % 4]];
    var review = b.review || (b.shelf === 'want' ? NOT_YET : '');
    return '<div class="book">' +
      '<div class="book-front" style="position:relative;height:260px;padding:7px;border-radius:10px;background:' + c[0] + ';display:flex">' +
        '<img loading="lazy" src="' + esc(b.cover) + '" alt="Cover of ' + esc(b.title) + '" style="flex:1;border-radius:6px;display:block;width:100%;min-width:0;height:100%;object-fit:contain;background:' + c[1] + '">' +
        '<button type="button" class="flip" aria-label="Flip ' + esc(b.title) + '" style="position:absolute;right:12px;top:12px;width:44px;height:44px;border-radius:50%;border:0;background:#12161F;color:#F4EFE6;font-size:18px;cursor:pointer">↻</button>' +
      '</div>' +
      '<div class="book-back" hidden style="height:260px;padding:16px;border-radius:10px;background:#F4EFE6;color:#12161F;border-left:7px solid ' + c[0] + ';display:flex;flex-direction:column;justify-content:space-between">' +
        '<p style="margin:0;font-size:14px;line-height:1.45;overflow:auto">' + esc(review) + '</p>' +
        '<button type="button" class="flip" style="align-self:flex-start;height:44px;padding:0 14px;border-radius:10px;border:0;background:#12161F;color:#F4EFE6;font-size:13px;font-weight:600;cursor:pointer">Close</button>' +
      '</div>' +
      '<p style="margin:10px 0 0;font-weight:600;font-size:15px;line-height:1.3">' + esc(b.title) + '</p>' +
      '<p style="margin:0;color:#9AA3B2;font-size:13px">' + esc(b.author) + '</p>' +
    '</div>';
  }

  var sections = document.querySelectorAll('[data-shelf]');
  sections.forEach(function (sec) {
    var key = sec.dataset.shelf;
    var list = (window.BOOKS || []).filter(function (b) { return b.shelf === key; });
    var row = sec.querySelector('.shelf');
    var btn = sec.querySelector('.see-all');
    row.innerHTML = list.map(card).join('');
    btn.textContent = 'See all (' + list.length + ') →';

    btn.addEventListener('click', function () {
      var open = !sec.classList.contains('gallery');
      sections.forEach(function (o) { o.hidden = open && o !== sec; o.classList.remove('gallery'); });
      sec.classList.toggle('gallery', open);
      btn.textContent = open ? '← Back' : 'See all (' + list.length + ') →';
      row.scrollLeft = 0;
      window.scrollTo(0, 0);
    });

    row.addEventListener('click', function (e) {
      var f = e.target.closest('.flip, .book-front img'); if (!f) return;
      var book = f.closest('.book');
      var front = book.querySelector('.book-front'), back = book.querySelector('.book-back');
      var opening = back.hidden;
      // Only one book open at a time, and the shelves stop drifting while one is open.
      document.querySelectorAll('.book-back:not([hidden])').forEach(function (b) { b.hidden = true; b.previousElementSibling.hidden = false; });
      front.hidden = opening; back.hidden = !opening;
      document.querySelectorAll('.shelf').forEach(function (r) { if (opening) r.setAttribute('data-paused', ''); else r.removeAttribute('data-paused'); });
      (opening ? back : front).querySelector('.flip').focus();
    });
  });
})();
