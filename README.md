# usmanmuhd.github.io

Portfolio of Muhammad Usman, live at https://usmanmuhd.github.io

Plain HTML, CSS and JavaScript, with no dependencies and no build step. Push to `main` and GitHub Pages redeploys.

- `index.html`: all the content. Career stops are the `<li>` items in `.line`, newest first.
- `styles.css`: layout, colours and CSS animation.
- `main.js`: the scroll journey, parallax and counters. Each career stop also needs a station name in `names` and an illustration in `marks`.

Visitors who prefer reduced motion, or press "Pause motion", get a static page with the career as a plain timeline.

To preview locally:

```bash
python3 -m http.server 4173
```
