# Pen plotter planner

I’m planning a desktop pen plotter. This tool lets me sketch a path and change the budget before choosing the hardware.

Change the ratio of X and Y cycles to draw a Lissajous curve on an A5 sheet. Two sine waves give the position. The planner samples the curve into 1,200 segments and adds their lengths. It divides that distance by the chosen feed rate to estimate drawing time, ignoring acceleration and pen lifts. Scrub the path or press **Draw**. With reduced motion enabled only manual scrubbing is available. **Save SVG** exports the full curve.

Each budget field is a whole line item in euros. These are editable estimates, not quotes or purchases. The planner keeps values in memory until reload.

No hardware connection is needed. The camera, paper alignment and feedback control ideas still need testing on a physical prototype.

## Run locally

Use Node.js 22.16 or later and pnpm 11. From this directory run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Add `?lang=de` for German or `?lang=en` for English. The default follows your browser. `pnpm build` type-checks the source and writes a static site to `dist/`.

## License

[MIT](LICENSE) covers this project's original source and illustrations. Third-party dependencies and linked websites keep their own terms.
