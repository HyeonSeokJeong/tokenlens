import { defineConfig } from "vite";

// GitHub Pages serves this repository from https://<user>.github.io/tokenlens/
// so every asset path has to carry that base. `npm run dev` uses the same base.
export default defineConfig({
  base: "/tokenlens/",
  build: {
    target: "es2020",
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes("ranks/o200k_base")) return "ranks-o200k";
          if (id.includes("ranks/cl100k_base")) return "ranks-cl100k";
          if (id.includes("js-tiktoken")) return "tiktoken-core";
          return undefined;
        },
      },
    },
  },
});
