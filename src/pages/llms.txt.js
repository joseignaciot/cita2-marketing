import source from '../llms.txt?raw';
import { fillPrices } from '../lib/pricing.js';

export const GET = () =>
  new Response(fillPrices(source), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
