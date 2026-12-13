# Pen plotter planner

[Open the plotter project](https://ibuiltstuff.com/projekte/plotter)

![Plotter preview with two handwritten samples of the letter l and the resulting pen path](preview.png)

I’m planning a desktop pen plotter. This tool lets me try the drawing software and adjust the parts budget before I choose the hardware.

## Try your handwriting

1. Type a short message, choose one of its letters and write it in the square. Select **Use sample**. Repeat up to four times per letter. Unwritten Latin letters use the sample alphabet.
2. Alternatively, expand **Import handwriting from paper**. Save the A4 SVG, print it on white paper and fill in as many cells as you like in black. Photograph the page upright in even light with all four corner squares visible. Choose a JPG, PNG or WebP under 12 MB.
3. Press **Shuffle** to change the order, slant and baseline of the samples. Scrub the path or press **Draw**. With reduced motion enabled only manual scrubbing is available. **Save SVG** exports the complete drawing at A5 size.

The browser identifies the four registration marks and maps the printed grid onto the photo. It thins each stroke to a centreline and traces the connected pixels. Paper samples can lose small dots or split at intersections. Their original stroke order cannot be recovered from a photo. Drawing directly preserves stroke order.

Samples and photos stay on this device. Reloading clears them. The program combines paths and geometric variation without training a model.

## Motion and hardware

The XY mode samples a Lissajous curve in 1,200 segments. The preview sums travel distances, including pen-up moves between strokes. Drawing time assumes constant speed and omits acceleration and lift delays.

Each budget field is a whole line item in euros. These are editable estimates. The component links are examples. No hardware connection is needed. The camera, paper alignment and feedback control ideas still need testing on a physical prototype.

## Run locally

Use Node.js 22.16 or later and pnpm 11. From this directory run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Add `?lang=de` for German or `?lang=en` for English. The default follows your browser. `pnpm build` type-checks the source and writes a static site to `dist/`.

## License

[MIT](LICENSE) covers this project's original source and illustrations. Third-party dependencies and linked websites keep their own terms.
