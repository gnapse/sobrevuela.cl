# Chile from the sky

One website with a folder for each flyover. Each page loads only its own files.

| Folder | Address | What it shows |
|---|---|---|
| [santiago](santiago/README.md) | `/santiago/` | The city of Santiago in front of the Andes |
| [chile](chile/README.md) | `/chile/` | The whole country from north to south, seen from about 80 km up. Prototype |

- `pnpm view`: serve every page at http://localhost:5180, on this computer only.
- `pnpm build`: write `dist/`, with one folder per page. Any static web host can serve it. There is no page at `/` yet.

## Add a flyover

Create a folder with `index.html`, `main.js` and any `*.worker.js`. Put the files the page loads in `data/web/` inside it. The rest of `data/` stays out of Git and is never served or built. Use relative addresses, so that the page works under any path or subdomain. `tools/view.mjs` and `tools/build.mjs` find the folder by its `index.html`.
