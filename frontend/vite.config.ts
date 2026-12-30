import { readdirSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
const pagesDir = fileURLToPath(new URL("./pages", import.meta.url));
const pageInputs = Object.fromEntries(
  readdirSync(pagesDir)
    .filter((file) => file.endsWith(".html"))
    .map((file) => [file.replace(/\.html$/, ""), `${pagesDir}/${file}`]),
);

export default defineConfig({
  build: {
    target: "es2020",
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        main: `${root}index.html`,
        ...pageInputs,
      },
    },
  },
});
