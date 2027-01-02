# Portfolio

The personal site of Mohammed Khalid, a full-stack engineer in Erbil, Iraq.

- **Experience, projects, teaching and skills** on one page.
- **A page for each project**, like [LendLoop](https://ultradevx.dev/projects/lendloop/), and one with [all of them](https://ultradevx.dev/projects/).
- **[About me](https://ultradevx.dev/about/)**, my [work](https://ultradevx.dev/work/) and my [courses](https://ultradevx.dev/courses/).
- **A 3D desk**, modeled in Blender and shown with three.js.
- **Real lessons to try**: the lamp and the Quran player from my Raylib course, and the cubes from the starter kit of my OpenGL course.
- **A classic and a modern look**. The classic one is black and white, like an old film, and only the red stays. The modern one has colors. The button in the top bar changes between them, and for a moment you see both.
- **It still reads well** without WebGL, and nothing moves by itself if you turn motion off.

## Run it

```sh
npm install
npm run dev
```

`npm run build` checks the types and builds the site into `dist`.

## Add a project page

Copy a folder in `projects`, and change its text, title and description. Then add its picture for links as `public/images/share-<folder>.jpg` (1200 x 630), its address in `public/sitemap.xml`, and a link on the home page and in `projects/index.html`. The top bar, the footer and the shared part of the head are in `parts`, and `vite.config.ts` puts them into every page.

## Deployment

- **GitHub Actions** builds every pull request. After a merge to `main` it deploys the site to GitHub Pages, at https://ultradevx.dev. The steps are in `.github/workflows/pages.yml`. The domain is at Cloudflare.
- **Vercel** serves a copy at https://ultradevx.vercel.app, and makes a preview for each pull request.

## The two looks

Both have the same sizes, so nothing jumps when you change the look. Only the first words are different: the classic look is the night, and the modern one is the day. There are two pairs of them, and each visit shows the other one. The colors, the fonts and the corners of both are at the top of `src/style.css`. `FILM` in `src/scenes.ts` paints the 3D scenes in black and white. The city is one drawing in two times: `public/images/city-classic.svg` and `city-modern.svg`, with every building at the same place.

The Quran recordings in `public/audio` are recited by Aaqib Azeez, from Wikimedia Commons: surah [100](https://commons.wikimedia.org/wiki/File:Chapter_100,_Al-Adiyat_%28Murattal%29_-_Recitation_of_the_Holy_Qur%27an.mp3), [101](https://commons.wikimedia.org/wiki/File:Chapter_101,_Al-Qaria_%28Murattal%29_-_Recitation_of_the_Holy_Qur%27an.mp3) and [102](https://commons.wikimedia.org/wiki/File:Chapter_102,_At-Takathur_%28Murattal%29_-_Recitation_of_the_Holy_Qur%27an.mp3). They are free to use (CC0). Here they are smaller, in mono with 96 kbit/s.

Built with TypeScript, three.js and Vite. The text is in `index.html` and `projects`, and the code is in `src`.
