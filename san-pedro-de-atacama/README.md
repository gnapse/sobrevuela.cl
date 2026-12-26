# San Pedro de Atacama from the sky

**Prototype.** The Valle de la Luna and the salt range in detail, with the town and the Licancabur in a simple version.

- `pnpm run view`: open http://localhost:5180/san-pedro-de-atacama/. Add `?movil` for the phone scene.

## The relief of the salt range

The open height models have 30 m, and the ridges come out soft. INPE (Brazil) gives away images of 2 m, taken by CBERS-4A, and the relief here comes from nine of them:

| File | What it does |
|---|---|
| `fetch.py` | Height models and OpenStreetMap |
| `pan.py` | The images of 2 m, only the salt range |
| `stereo.py` | Pairs of images from neighbouring orbits: the same ridge seen from two sides, 8 degrees apart. Corrects the ridges by up to 20 m |
| `relief.py` | Joins the pairs with Copernicus. Then reads the small slopes from how the light changes between dates. Also takes the light out of the colour |
| `carve.py` | Makes the walls as steep as their shadows say |
| `stack.py`, `near.py`, `far.py` | Ground colour: tint from Sentinel-2, brightness from the images of 2 m; and the horizon |
| `export.py`, `pack.py` | Write `data/web/`. `unpack.js` reads it |

Order: `fetch`, `pan` (with the dates in `SUNS` of `relief.py` and `PAIRS` of `stereo.py`), `far`, `stack`, `stereo`, `relief`, `near`, `export`. Everything runs on the processor. `relief` takes 5 minutes, the rest seconds to 2 minutes. `stereo`, `relief` and `carve` need OpenCV (`opencv-python-headless`), which is not in `requirements.txt`.

`carve.py` leaves the date in `CHECK` out of the work and says at the end how well its shadows match.

Good from about 800 m away, which is the nearest the camera goes. Closer, the ground is soft. The image of 15 May 2025 has cloud shadows: only `stereo.py` uses it.

See [CREDITS.md](CREDITS.md) for sources and licences.
