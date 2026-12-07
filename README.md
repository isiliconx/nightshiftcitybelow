# Night Shift — City Below

An interactive, procedural 3D cutaway of Mercer Street, from its nighttime storefronts to the subway tunnels below.

**Live site:** https://isiliconx.github.io/nightshiftcitybelow/

## Run locally

With Node.js 18 or newer, run:

```sh
npm start
```

Then open http://localhost:3000. The site has no package dependencies to install. Three.js and the fonts are bundled in `vendor/`. The geometry, textures, signs, lights, crowds, trains, and vehicles are generated in the browser.

## Controls

- Drag to orbit. Scroll or pinch to zoom. The automatic orbit resumes after a few seconds without input.
- Use the level buttons to focus on the street, ticket hall, platforms, or lower line.
- Use the playback button and timeline to pause or scrub the 64-second loop.
- Focus the scene and use the arrow keys to orbit or `+` and `-` to zoom.

The included GitHub Actions workflow deploys updates to GitHub Pages whenever `main` changes.
