import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base so the build works from any folder (artifact hosting included).
export default defineConfig({
  base: "./",
  plugins: [react()],
});
