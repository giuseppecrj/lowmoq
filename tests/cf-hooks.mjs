export async function resolve(specifier, context, next) {
  if (specifier === "cloudflare:workers") {
    return {
      url: new URL("../src/shims/cloudflare-workers.ts", import.meta.url).href,
      shortCircuit: true,
    };
  }
  return next(specifier, context);
}
