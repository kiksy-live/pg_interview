import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    // Next.js build output, caches and generated files are not source code.
    ignores: [
      "node_modules/**",
      ".next/**",
      ".next-dev/**",
      ".next-*/",
      ".cache/**",
      "public/**",
      "*.tsbuildinfo",
      "next-env.d.ts",
      // CommonJS build-tooling configs (not application source)
      "tailwind.config.js",
      "postcss.config.js",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default eslintConfig;
