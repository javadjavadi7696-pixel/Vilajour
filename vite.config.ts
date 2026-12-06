import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const extraHosts = (process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          dates: ["react-multi-date-picker", "react-date-object"],
        },
      },
    },
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    allowedHosts: ["localhost", "127.0.0.1", ...extraHosts],
    proxy: {
      // برای توسعهٔ پنل مدیریت در کنار `npm run dev:api`
      "/api": {
        target: "http://127.0.0.1:8081",
        changeOrigin: false,
      },
    },
  },
});
