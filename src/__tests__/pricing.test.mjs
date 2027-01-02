import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { prices, fillPrices } from '../lib/pricing.js';

describe('own prices (src/content/pricing.json)', () => {
  it('match the approved monthly price list, ex VAT', () => {
    const monthly = Object.fromEntries(Object.entries(prices).map(([key, value]) => [key, value.monthly]));
    assert.deepEqual(monthly, {
      service_business: 29,
      restaurant: 39,
      tourism_activities: 29,
      addon_whatsapp: 28,
      addon_ai_assistant: 29,
      addon_payments: 18,
      addon_sms: 15,
      addon_voice_assistant: 29,
      addon_invoicing: 29,
      addon_invoicing_certified: 42,
      addon_email_inbox: 29,
      addon_session_bonos: 9,
    });
  });

  it('fills price tokens and rejects unknown ones', () => {
    assert.equal(fillPrices('%price:restaurant.monthly% €'), '39 €');
    assert.equal(fillPrices('%price:addon_session_bonos.yearly% €'), '90 €');
    assert.throws(() => fillPrices('%price:nope.monthly%'), /Unknown price token/);
  });
});
