# samhesman website

Sam Hesman's personal website: an academic side and a professional side, built from the approved mock-ups (December 2026).
It is a plain static site (HTML, CSS and a little JavaScript, no build step), made to be hosted on GitHub Pages.

## Pages

| File | Page |
|---|---|
| `index.html` | Academic home (Fun mode: Luther; triple-click "Academic" for the scribe) |
| `about.html`, `work.html`, `bookshelf.html`, `notes.html`, `cv.html`, `contact.html` | Academic pages |
| `professional.html` | Professional home (Fun mode: hailstorm and adjuster) |
| `experience.html`, `what-i-do.html`, `pro-contact.html` | Professional pages |
| `back-room.html` | Flashcards and parsing drill, reached from the Ω in the academic footer |
| `404.html` | Page-not-found |

## Where things live

- `css/site.css`: shared look (colours, header, footer, animations).
- `js/site.js`: Fun mode, the scribe easter egg, drifting shelves, Work filters, tap-a-word verse.
- `data/books.js`: the bookshelf list. Add a book by copying an entry and dropping its cover in `images/books/`.
- `js/backroom.js`: flashcard deck and parsing-drill questions.
- `images/`: photos, book covers, journal covers and logos.

## Still to fill in

- Email addresses (both Contact pages say "not publicly available").
- Links: Academia.edu, LinkedIn (both Contact pages), CV PDF (`cv.html`), résumé PDF (`experience.html`, `pro-contact.html`), "Read the abstract" (`work.html`).
- Amazon links for the John, Romans, Galatians, Ephesians, Philippians and Colossians reader's journals (`work.html`).
- Doctoral-plans line on `about.html`.
- Book reviews in `data/books.js` (the ones in [brackets]).
- Professional home tiles and What I do steps use placeholder art in places.

## Previewing locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Going live (not yet)

Nothing is published yet. When ready: GitHub Pages on a private repository needs GitHub Pro; otherwise make the repository public, then turn on Pages (Settings → Pages → Deploy from branch → `main`, root). A custom domain can be added there later.
