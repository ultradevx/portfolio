# Portfolio

The personal site of Mohammed Khalid, a full-stack engineer in Erbil, Iraq.

- **Experience, projects, teaching and skills** on one page.
- **3D scenes** shown with three.js: a desk modeled in Blender, and a sphere you can build from more or fewer triangles.
- **Light and dark themes**, and the page still reads well without WebGL.

## Run it

```sh
npm install
npm run dev
```

`npm run build` checks the types and builds the site into `dist`.

## Deployment

- **Vercel** serves the main site, https://ultradevx.vercel.app, and makes a preview for each pull request.
- **GitHub Actions** builds every pull request. After a merge to `main` it also deploys a copy to https://ultradevx.github.io/portfolio. The steps are in `.github/workflows/pages.yml`.

Built with TypeScript, three.js and Vite. The text is in `index.html` and the code is in `src`.
