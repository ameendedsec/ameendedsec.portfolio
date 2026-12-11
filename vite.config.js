import { defineConfig } from "vite";
import { profile, projects } from "./src/content.js";

const publicContent = { profile, ...projects };
const htmlEntities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/ameendedsec.portfolio/" : "/",
  plugins: [{
    name: "portfolio-content",
    transformIndexHtml(html) {
      return html.replace(/\{\{(\w+)\.(\w+)\}\}/g, (_, section, field) => {
        const value = publicContent[section]?.[field];
        if (typeof value !== "string") throw new Error(`Missing portfolio content: ${section}.${field}`);
        return value.replace(/[&<>"']/g, (letter) => htmlEntities[letter]);
      });
    }
  }],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/three/build/three.core.js")) return "three-core";
        }
      }
    }
  }
}));
