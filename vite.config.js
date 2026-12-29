import { defineConfig, transformWithEsbuild } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "quiz-jsx",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/pokimon.js"))
          return transformWithEsbuild(code, id, { loader: "jsx" });
      },
    },
    react(),
  ],
  optimizeDeps: { esbuildOptions: { loader: { ".js": "jsx" } } },
});
