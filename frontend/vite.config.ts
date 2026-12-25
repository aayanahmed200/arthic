import { defineConfig, type Plugin } from "vite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const page = (name: string) => fileURLToPath(new URL(`./${name}.html`, import.meta.url));
const footerPath = fileURLToPath(new URL("./src/partials/footer.html", import.meta.url));
const footerMarker = "<!-- site-footer -->";

function siteFooter(): Plugin {
  return {
    name: "site-footer",
    transformIndexHtml(html) {
      if (!html.includes(footerMarker)) {
        throw new Error("Page is missing the shared footer placeholder: " + footerMarker);
      }
      const footer = readFileSync(footerPath, "utf8").trim();
      return html.replace(footerMarker, () => footer);
    },
  };
}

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
        sampleQuestions: page("sample-questions"),
        subjects: page("subjects"),
        lcat: page("lcat"),
        net: page("net"),
        css: page("css"),
        mdcat: page("mdcat"),
        plan: page("plan"),
        progress: page("progress"),
        revision: page("revision"),
        "revision-lcat": page("revision-lcat"),
        "revision-net": page("revision-net"),
        "revision-css": page("revision-css"),
        "revision-mdcat": page("revision-mdcat"),
        "lcat-mathematics": page("lcat-mathematics"),
        "lcat-verbal-reasoning": page("lcat-verbal-reasoning"),
        "lcat-logical-reasoning": page("lcat-logical-reasoning"),
        "lcat-english": page("lcat-english"),
        "lcat-analytical-reasoning": page("lcat-analytical-reasoning"),
        "net-mathematics": page("net-mathematics"),
        "net-physics": page("net-physics"),
        "net-chemistry": page("net-chemistry"),
        "net-computer-science": page("net-computer-science"),
        "net-english": page("net-english"),
        "net-biology": page("net-biology"),
        "css-general-studies": page("css-general-studies"),
        "css-pakistan-studies": page("css-pakistan-studies"),
        "css-economics": page("css-economics"),
        "css-international-relations": page("css-international-relations"),
        "css-english": page("css-english"),
        "css-analytical-reasoning": page("css-analytical-reasoning"),
        "css-civics-and-ethics": page("css-civics-and-ethics"),
        "css-governance": page("css-governance"),
        "mdcat-biology": page("mdcat-biology"),
        "mdcat-physics": page("mdcat-physics"),
        "mdcat-chemistry": page("mdcat-chemistry"),
        "mdcat-logical-reasoning": page("mdcat-logical-reasoning"),
        "mdcat-english": page("mdcat-english"),
        terms: page("terms"),
        waitlist: page("waitlist"),
        notFound: page("404"),
        errorPage: page("500"),
      },
    },
  },
  plugins: [siteFooter()],
  server: { port: 5173 },
});
