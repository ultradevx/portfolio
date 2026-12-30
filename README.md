# Portfolio

The personal site of Mohammed Khalid, a full-stack engineer in Erbil, Iraq.

- **Experience, projects, teaching and skills** on one page.
- **3D scenes** shown with three.js: a desk modeled in Blender, and a sphere you can build from more or fewer triangles.
- **A black and a light theme**. It starts in black, and the page still reads well without WebGL.

## Run it

```sh
npm install
npm run dev
```

`npm run build` checks the types and builds the site into `dist`.

## Deployment

- **GitHub Actions** builds every pull request. After a merge to `main` it deploys the site to GitHub Pages, at https://portfolio.ultradevx.dev. The steps are in `.github/workflows/pages.yml`. The domain is at Cloudflare.
- **Vercel** serves a copy at https://ultradevx.vercel.app, and makes a preview for each pull request.

Built with TypeScript, three.js and Vite. The text is in `index.html` and the code is in `src`.
