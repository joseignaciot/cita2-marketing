// Runs at build time for every prerendered page: resolves price tokens used in
// content JSON, markdown, meta tags and JSON-LD.
import { defineMiddleware } from 'astro:middleware';
import { fillPrices } from './lib/pricing.js';

export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  const type = response.headers.get('content-type') ?? '';
  if (!type.includes('text/html') && !type.includes('text/plain')) return response;
  return new Response(fillPrices(await response.text()), response);
});
