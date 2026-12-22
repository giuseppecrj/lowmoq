import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const config = [
  { ignores: [".next/**", "node_modules/**", ".pglite/**", "dist/**", ".wrangler/**", ".vinext/**", ".cloudflare/**"] },
  ...nextCoreWebVitals,
];

export default config;
