import { existsSync } from 'node:fs';
export async function resolve(specifier, context, next) {
  if (specifier.startsWith('.') && !/\.(js|mjs|json)$/.test(specifier)) {
    const candidate = new URL(specifier + '.js', context.parentURL);
    if (existsSync(candidate)) return next(specifier + '.js', context);
  }
  return next(specifier, context);
}
