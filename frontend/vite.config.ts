import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const page = (name: string) => fileURLToPath(new URL(`./${name}.html`, import.meta.url));

export default defineConfig({
  appType: "mpa",
  build: {
    target: "es2020",
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        main: page("index"),
        apply: page("apply"),
        careers: page("careers"),
        cookies: page("cookies"),
        method: page("method"),
        privacy: page("privacy"),
        pricing: page("pricing"),
        signIn: page("signin"),
        studyPreview: page("study-preview"),
        subjects: page("subjects"),
        lcat: page("lcat"),
        net: page("net"),
        css: page("css"),
        mdcat: page("mdcat"),
        terms: page("terms"),
        waitlist: page("waitlist"),
        notFound: page("404"),
      },
    },
  },
  server: { port: 5173 },
});
