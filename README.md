# Portfolio

The personal site of Mohammed Khalid, a full-stack engineer in Erbil, Iraq.

- **Experience, projects, teaching and skills** on one page.
- **A page for each project**, like [LendLoop](https://portfolio.ultradevx.dev/projects/lendloop/).
- **3D scenes** shown with three.js: a desk modeled in Blender, and a teapot you can build from more or fewer triangles.
- **A classic and a modern look**. The classic one is black and white, like an old film, and only the red stays. The modern one has colors. The button in the top bar changes between them, and for a moment you see both.
- **It still reads well** without WebGL, and nothing moves by itself if you turn motion off.

## Run it

```sh
npm install
npm run dev
```

`npm run build` checks the types and builds the site into `dist`.

## Add a project page

Copy a folder in `projects`, and change its text, title and description. Then add its picture for links as `public/images/share-<folder>.jpg` (1200 x 630), its address in `public/sitemap.xml`, and a link on the home page. The top bar, the footer and the shared part of the head are in `parts`, and `vite.config.ts` puts them into every page.

## Deployment

- **GitHub Actions** builds every pull request. After a merge to `main` it deploys the site to GitHub Pages, at https://portfolio.ultradevx.dev. The steps are in `.github/workflows/pages.yml`. The domain is at Cloudflare.
- **Vercel** serves a copy at https://ultradevx.vercel.app, and makes a preview for each pull request.

## The two looks

Both have the same text and the same sizes, so nothing jumps when you change the look. The colors, the fonts and the corners of both are at the top of `src/style.css`. `FILM` in `src/scenes.ts` paints the 3D scenes in black and white. The city is one drawing in two times: `public/images/city-classic.svg` and `city-modern.svg`, with every building at the same place.

Built with TypeScript, three.js and Vite. The text is in `index.html` and `projects`, and the code is in `src`.
