# Portfolio

A static Astro portfolio with a WebGL 2 introduction, Tailwind CSS and Lucide Astro icons.

Live site: [www.luiz.ink](https://www.luiz.ink/). Pushes to `main` build the static site in GitHub Actions and rsync `dist/` to the VPS (`.github/workflows/deploy.yml`); nginx serves it from `/var/www/luiz.ink`. Needs the `VPS_HOST`, `VPS_USER` and `VPS_SSH_KEY` repo secrets.

The board lettering uses Tektur Medium, headings use Space Grotesk and body text uses JetBrains Mono. All three fonts are hosted locally under the [SIL Open Font License](public/fonts/OFL.txt).

## Customize

Edit [`src/config.ts`](src/config.ts) for the title, colors, animation timing, profile, featured projects and the MorfHQ link. [`src/skills.ts`](src/skills.ts) supplies the skill lists and translated headings for both the homepage and the CV. The homepage starts in the light theme unless the visitor has saved a preference. Contact details for the printable CV live in [`src/cv/content.ts`](src/cv/content.ts).

Replace [`public/avatar.webp`](public/avatar.webp) with your own optimized image, or change `profile.image` in the config to another file in `public/`. The original profile photo is preserved at [`src/assets/avatar-source.png`](src/assets/avatar-source.png), and `public/avatar.webp` is a 294×294 black-and-white render of it, so the grayscale is baked into the pixels instead of a CSS filter. To refresh it after replacing the source, re-render a square grayscale WebP with the same luma weights the browser used (`0.2126`/`0.7152`/`0.0722`), so the page looks identical.

The Open Graph image at `/og-image.png` is generated during the static build from `meta.title`, `meta.description`, the dark theme colors, and the domain in `meta.siteUrl`. Text is converted to vector paths with opentype.js from the TTFs in `src/assets/fonts`, so the card renders identical brand type on any build machine with no system fonts required.

General icons use Lucide in [`src/components/Icon.astro`](src/components/Icon.astro).

## Board introduction

[`src/board/model.ts`](src/board/model.ts) places the parts on a 780 × 606 board. Edit the traces in [`pcb.ts`](src/board/pcb.ts), the halftone shader in [`render.ts`](src/board/render.ts) and the camera and scroll timing in [`intro.ts`](src/board/intro.ts). [`Mark.astro`](src/components/Mark.astro) supplies the logo on the chips, in the navigation and in the signature. The outer L becomes the first letter of `profile.name`.

[`BoardLettering.astro`](src/components/BoardLettering.astro) traces the remaining letters with an SVG mask over Tektur Medium text. Each path follows the center of a letter in the font’s 1000-unit grid. Scrolling forward draws the strokes in order, and scrolling back retraces them.

The introduction, board and projects share one viewport. [`PortfolioCopy.astro`](src/components/PortfolioCopy.astro) lays them out side by side or stacks them on phones. [`ProjectCards.astro`](src/components/ProjectCards.astro) uses GSAP to fan out the local project marks on hover and keyboard focus. The links and descriptions stay in place. The first viewport of scrolling draws the signature. Even on a fast swipe, the board stays in place until the last stroke has been visible for 600 ms. Scroll farther to reach Skills or use the Skills link at any time. The reveal button can also advance through the two steps. With reduced motion, the button shows the signature immediately and scrolling goes straight to the skills.

The **Skills** link jumps directly to [`Skills.astro`](src/components/Skills.astro). Hover, focus or tap a group to change the symbol on [`SkillChip.astro`](src/components/SkillChip.astro). Switching languages keeps visitors on the same screen. In [`Footer.astro`](src/components/Footer.astro), moving the pointer across the signature reveals a second layer of blue ink through a circular mask. The signature and arrow return to the board.

Drag the board to rotate it, focus it and use the arrow keys, or choose **Flip board**. On a touchscreen, start a drag sideways to rotate and swipe vertically to scroll. [`orbit.ts`](src/board/orbit.ts) tracks the cursor for metallic reflections and lets a flick coast briefly. Holding the board still before release stops it. Double-click empty space on the board to face forward again. Home or Escape restores the original view. [`camera.ts`](src/board/camera.ts) fits the projected corners, including the pins and solder joints, inside the viewport. The side columns fade when zooming needs their space. [`underside.ts`](src/board/underside.ts) draws the reverse side on demand.

Hover or focus a part to highlight the matching content. Activating memory focuses Projects, the processor focuses the introduction, USB-C activates the reveal button, and the wireless module jumps to Skills. Pressing RESET or the LED matrix sends a signal. [`traces.ts`](src/board/traces.ts) supplies the paths for the board and [`signals.ts`](src/board/signals.ts).

[`motion.ts`](src/board/motion.ts) uses GSAP for the language menu, interactive dot grid, LED startup sweep and theme transition. The final viewport of scrolling controls the board exit and the Skills entrance. Both timelines follow a shared playhead that eases toward the scroll position so a fast swipe still shows the chip and categories coming into view. The LED columns light up once per tab. The theme animates a shared board tilt and a blend between two shader palettes. The matrix briefly displays the sun or moon before returning to the logo. Reduced motion keeps the content in place and switches themes immediately.

[`visibility.ts`](src/board/visibility.ts) projects the raised parts onto the LED plane using the camera angle and distance. Their silhouettes mask both the animated LEDs and the glow. When changing a component near the matrix, keep its dimensions in `obstacle()` in sync with the mesh.

The six front controls have individual vertex ranges in [`model.ts`](src/board/model.ts). Their travel distances keep the component tops, LED lenses and printed marks together as they depress and rebound.

Press RESET three times within two seconds or tap the pixel snake on the back to play [Snake](src/board/snake.ts). The camera centres on the 13 × 8 LEDs, switching instantly if reduced motion is enabled. Use the arrow keys, the on-screen arrows or a swipe on the LEDs to steer towards the gold light. The circular arrow restarts the game. Press Escape or use the close button to return to the portfolio.

The homepage styles include small light and dark board previews for the first paint. If the board is still loading after 320 ms, four parts lift and settle using crops of the inline preview. The LEDs turn on when the first 3D frame is ready. Browsers without WebGL 2 load [`board.webp`](public/board.webp) or [`board-dark.webp`](public/board-dark.webp) underneath the same SVG lettering. To refresh both images, run this in the browser console on the local Astro development site and save the downloads in `public/`.

```js
const { createRenderer } = await import('/src/board/render.ts');
const canvas = document.createElement('canvas');
const draw = createRenderer(canvas);
for (const darkMix of [0, 1]) {
  draw({ x: 385, y: 303, pitch: 0, yaw: 0, scale: 1, distance: 2500 }, 840, 660, 1.4, { darkMix });
  const link = document.createElement('a');
  link.download = darkMix ? 'board-dark.webp' : 'board.webp';
  link.href = canvas.toDataURL('image/webp', 0.82);
  link.click();
}
```

Then regenerate the previews from the project root.

```sh
node --input-type=module -e "import sharp from 'sharp'; for (const suffix of ['', '-dark']) await sharp('public/board'+suffix+'.webp').resize(504).avif({quality:34,effort:7,chromaSubsampling:'4:2:0'}).toFile('src/assets/board-preview'+suffix+'.avif')"
```

## Run

```sh
npm install
npm run dev
```

Run `npm run build` to generate the static site in `dist/`.

## CV

The English, Italian and Portuguese CVs share `src/cv/Resume.astro`. The English print URL at `/cv/print/` uses the same component. Edit roles, education, dates and translations in `src/cv/content.ts`. Check the availability and expected graduation date when applications change.

`src/cv/metrics.json` holds a dated aggregate snapshot. Run `npm run cv:refresh -- <ssh-host-alias>` from a machine that already has SSH access to the VPS and a trusted host key. SSH options such as `-i <identity-file>` go before the host. The remote account must be able to run `runuser -u postgres`. The script uses read-only transactions and the build needs no credentials.

- n9ne uses its production message and command counters. The account count includes distinct accounts with a positive command count. It measures cumulative usage and says nothing about monthly activity.
- wsio counts stored profile views and link clicks. Repeat visits may contribute multiple events.

Review the snapshot diff and run `npm run build`. For an updated PDF, open the relevant CV, choose Print / Save PDF and use A4 with browser headers and footers disabled.

## Design studies

`npm run concepts` builds an offline comparison at `review/Concepts.html` plus one HTML file per direction. The studies reuse the CV snapshot. Run the command again after a refresh. Only the normal Astro pages go into the deployed `dist/`.

The instrument measures press duration locally. The publication uses an SVG drawing. The cinema slider scrubs through Blender renders. The geometry lives in `concepts/model.py` and the WebP frames in `concepts/art/`. To revise a render, use Python with `bpy` 4.5 in a scratch directory. The script accepts the mode (switch, pressed or metal), width, sample count and layer separation between 0 and 1. For the metal sequence use the frame number divided by 15. Convert the resulting PNG to WebP and replace the corresponding asset before rebuilding the concepts.
