# Resident Compliance by WithCoverage landing page

A static page: no build step and no dependencies.

- `index.html`: all page copy and structure
- `css/styles.css`: styles
- `js/main.js`: demo form, revenue calculator, animated text threads
- `assets/`: fonts and images

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Before launch

- The demo form does not send anything yet (see the top of `js/main.js`).
- `index.html` has a `noindex` tag, which keeps the page out of search results. Remove it when the page should be found.
