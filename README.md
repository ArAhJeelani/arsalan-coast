# Arsalan's portfolio

A painted harbour you can sail through. The original coast painting is rebuilt as a 3D scene, with day and night modes.

## Run it

```
npm install
npm run dev            # develop
npm run build          # production build into dist/
npm run preview        # serve dist/ at http://127.0.0.1:4173
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`, and `npm run browser-check` (needs Chrome and a running preview).

## Edit it

- Projects: `src/content.ts`. The About and Outside paragraphs: `src/components/Views.tsx`.
- Camera position for each view: `src/coast/scenes.ts`.

## How the painting became 3D

`scripts/coast/` made the files in `public/assets/coast/`. It only needs to run again if the painting changes.

1. `depth.py` estimates depth with Depth Anything V2 Small, running locally.
2. `masks.py` separates land and boats from sky and water.
3. `layers.py` paints in what each layer was hiding, fits the depth to the sea plane and marks the windows that glow at night.

Each takes a work folder holding `coast.png` (the original is in git history at `dist/assets/coast.png`) and `model.onnx`; `layers.py` also takes the output folder. They need numpy, scipy, Pillow, opencv-python-headless and onnxruntime.

`marks.py`, `strokes.py`, `shore.py` and `upscale.py` are the one-off scripts behind the painted logos, the pastel strokes, the open water and the sharper boats. They are kept for reference and expect the original work folders.

The browser projects those layers onto geometry with hand-written WebGL2 in `src/coast/`. Without WebGL, the painting is shown as it is.

## Deploy

Vercel builds from `vercel.json`. Set `SITE_URL` if link previews need a custom domain.
