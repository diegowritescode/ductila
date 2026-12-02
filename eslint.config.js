import js from "@eslint/js";
import tseslint from "typescript-eslint";

// ADR-002: the deterministic core may not call implementation-defined math.
const banned = ["exp", "expm1", "log", "log2", "log10", "log1p", "pow", "sin", "cos", "tan", "asin", "acos", "atan", "atan2", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh", "cbrt", "hypot", "random"];

export default tseslint.config(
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
);
