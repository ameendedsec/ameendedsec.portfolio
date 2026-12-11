import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["dist/**", "node_modules/**"] },
  js.configs.recommended,
  { files: ["app.js", "art.js", "cube.js", "src/**/*.js"], languageOptions: { globals: globals.browser } },
  { files: ["tests/**/*.{js,cjs}", "*.config.js"], languageOptions: { globals: globals.node } },
  { files: ["tests/browser.cjs"], languageOptions: { globals: globals.browser } }
];
