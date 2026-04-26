import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",   // 🔥 THIS LINE FIXES YOUR ISSUE
  server: {
    proxy: {
      "/api": "http://127.0.0.1:3001",
    },
  },
});