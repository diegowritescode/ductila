import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// ADR-002: the deterministic core may not call implementation-defined math.
const banned = ["exp", "expm1", "log", "log2", "log10", "log1p", "pow", "sin", "cos", "tan", "asin", "acos", "atan", "atan2", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh", "cbrt", "hypot", "random"];

export default tseslint.config(
  { ignores: ["**/.next/**", "**/node_modules/**", "apps/web/next-env.d.ts", "apps/web/e2e/.*/**", "packages/engine-archive/versions/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["packages/detmath/src/**/*.ts", "packages/engine/src/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-properties": ["error", ...banned.map((property) => ({ object: "Math", property, message: "ADR-002: use @strukt/detmath; native Math results differ between JS engines." }))],
      "no-restricted-syntax": ["error",
        { selector: "BinaryExpression[operator='**']", message: "ADR-002: ** is implementation-defined for non-integer results. Use @strukt/detmath or a loop." },
        { selector: "AssignmentExpression[operator='**=']", message: "ADR-002: **= is not allowed in the deterministic core." },
      ],
    },
  },
  {
    // The web app: the rules of hooks, and effects that list what they depend on.
    files: ["apps/web/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: { "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "error" },
  },
  {
    // The embeddable player is a plain script that runs in any page.
    files: ["apps/web/public/**/*.js"],
    languageOptions: { sourceType: "script", globals: { HTMLElement: "readonly", document: "readonly", customElements: "readonly", location: "readonly", URL: "readonly" } },
  },
  {
    // The Lab bench: plain Node processes that run in containers.
    files: ["packages/lab/bench/**/*.mjs"],
    languageOptions: { globals: { process: "readonly", performance: "readonly", setTimeout: "readonly", clearTimeout: "readonly" } },
  },
  {
    // Node scripts and configuration files.
    files: ["**/*.mjs"],
    languageOptions: { globals: { process: "readonly", console: "readonly" } },
  },
);
