# Sobrevuela

Chile from the air: one website with a folder for each flyover. Each page loads only its own files. Planned address: `sobrevuela.cl`.

| Folder | Address | What it shows |
|---|---|---|
| [index.html](index.html), `portada/` | `/` | Home page: one panel per flyover |
| [santiago](santiago/README.md) | `/santiago/` | The city of Santiago in front of the Andes |
| [chile](chile/README.md) | `/chile/` | The whole country from north to south, seen from about 80 km up. Prototype |
| [isla-de-pascua](isla-de-pascua/README.md) | `/isla-de-pascua/` | The whole of Rapa Nui, with closer views of the moai |

- `pnpm view`: serve every page at http://localhost:5180, on this computer only.
- `pnpm build`: write `dist/`, with the home page and one folder per flyover. Any static web host can serve it.

## Add a flyover

Create a folder with `index.html`, `main.js` and any `*.worker.js`. Put the files the page loads in `data/web/` inside it. The rest of `data/` stays out of Git and is never served or built. Use relative addresses, so that the page works under any path or subdomain. `tools/view.mjs` and `tools/build.mjs` find the folder by its `index.html`. Add the home button (`#home`, a link to `../`) as in the other pages.

## Home page

`index.html` shows a still picture per flyover. On a computer, pointing at a panel plays a 12-second loop, which is only downloaded then. The pictures and loops are in `portada/data/web/`, not in Git. To make them again, run `pnpm view`, and in another terminal:

```sh
CHROMIUM=/path/to/chromium sh portada/media.sh
```

- `portada/santiago.mjs` and `portada/chile.mjs` hold the camera moves. The two loops come from the real flyovers.
- `portada/isla.py` makes the Isla de Pascua picture from the ESA WorldCover Sentinel-2 composite of 2021 (CC BY 4.0). The land is real; the open sea is painted. The credits are on the page.
- The Isla de Pascua panel says "Pronto" and has no link. When that flyover is ready, make it a link like the other two.
