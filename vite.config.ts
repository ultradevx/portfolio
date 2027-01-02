import { existsSync, readdirSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

const SITE = "https://ultradevx.dev";
// Every folder with an index.html is a page
const pages = ["about", "courses", "logos", "projects", "work", ...readdirSync("projects").map((name) => `projects/${name}`)].map((folder) => `${folder}/index.html`).filter((page) => existsSync(page));

// Every page has the same head, top bar and footer. They are in parts/, and a page
// asks for one with <!-- part: name -->. The {{words}} come from the page itself
const parts: Plugin = {
  name: "parts",
  transformIndexHtml: {
    order: "pre",
    handler(html, { path }) {
      const address = path.replace("index.html", "");
      const page = address.split("/").at(-2);
      const words: Record<string, string> = {
        title: html.match(/<title>(.*)<\/title>/)![1],
        description: html.match(/name="description" content="(.*)"/)![1],
        address: SITE + address,
        picture: `${SITE}/images/${page ? `share-${page}.jpg` : "share.jpg"}`,
      };
      // A part can ask for other parts
      const fill = (text: string): string =>
        text.replace(/ *<!-- part: (\w+) -->\n/g, (_, part) => fill(readFileSync(`parts/${part}.html`, "utf8")));
      return fill(html)
        .replace(/\{\{(\w+)\}\}/g, (_, word) => words[word]);
    },
  },
  handleHotUpdate({ file, server }) {
    if (file.includes("/parts/")) server.ws.send({ type: "full-reload" });
  },
};

export default defineConfig({
  plugins: [parts],
  build: {
    rolldownOptions: { input: ["index.html", "404.html", ...pages] },
  },
});
