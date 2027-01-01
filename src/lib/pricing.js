// Single source of truth for our own prices: src/content/pricing.json.
import data from '../content/pricing.json' with { type: 'json' };

const plan = (id) => {
  const { monthly, yearly } = data.businessTypes.find((type) => type.id === id);
  return { monthly, yearly };
};

export const prices = {
  service_business: plan('servicios'),
  restaurant: plan('restaurantes'),
  tourism_activities: plan('turismo'),
  ...Object.fromEntries(
    data.addons.map(({ priceKey, price, yearly }) => [priceKey.split('.')[0], { monthly: price, yearly }]),
  ),
};

const TOKEN = /%price:([a-z_]+)\.(monthly|yearly)%/g;

/** Replaces %price:plan.period% tokens with the figure from pricing.json. */
export function fillPrices(text) {
  return text.replace(TOKEN, (match, key, period) => {
    const value = prices[key]?.[period];
    if (value === undefined) throw new Error(`Unknown price token: ${match}`);
    return String(value);
  });
}
