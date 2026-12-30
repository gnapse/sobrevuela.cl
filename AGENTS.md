# Working on Sobrevuela

Read the relevant page README before changing a flyover. Use [NEW-PLACE.md](NEW-PLACE.md) for a new page or a change to shared controls, navigation, rendering or data. Use [EDITORIAL.md](EDITORIAL.md) for Spanish text, names and sources.

- Keep public place IDs and old URLs working. Test both the menu and a fresh link. A camera target can differ from the landmark. Check the coordinate system and source before moving a label.
- Reuse the controls, flight clock, links, cards and recovery code in `portada/`. Document which layers and return links make sense for the place. Keep local studies out of the public build with `LOCAL_ONLY`.
- Check facts against the linked source. Record secondary sources and estimates in the page documentation. Keep production notes out of visitor text.
- For visual work, capture a baseline **before** editing. Follow the [local checks](README.md#local-checks) and the [review checklist](NEW-PLACE.md#review-a-flyover). Test other consumers of shared code. Report what you could verify on a physical device separately from emulation.
- Run `pnpm check` and `pnpm build` for site changes. Investigate differences before saving hashes or images. Preserve the original references until review. Keep generated data, local measurements and raw downloads out of Git.
- For releases, verify the code revision, the default GitHub data download and the live site separately. A working local build can depend on an unpublished archive. See [release checks](NEW-PLACE.md#verify-a-release).

## Buildings and vegetation

- Before adding a style, review the shared modules in `portada/` and the guides to [building details](NEW-PLACE.md#optional-close-detail), [city rendering](NEW-PLACE.md#reuse-the-city-renderer) and [vegetation](NEW-PLACE.md#vegetation). Reuse an existing style when it fits the place.
- Add reusable styles and profiles to the shared modules. Document when to use them in `NEW-PLACE.md`. Reuse the existing distance and loading controls.
- Keep geographic data, local placement rules, style selection and unique landmarks in the page directory. Document local choices and sources in the page README.
