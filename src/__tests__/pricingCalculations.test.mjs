/**
 * pricingCalculations.test.mjs
 * Tests de la lógica de cálculo de precios del marketing site.
 * Ejecución: node --test src/__tests__/pricingCalculations.test.mjs
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// ─── Importar el módulo bajo test ────────────────────────────────────────────
import {
  buildPricingTable,
  annualSaving,
  resolvePricing,
  DEFAULT_PRICING,
  DEFAULT_COMPETITORS,
} from '../utils/pricingCalculations.js';

// ─── Constantes de referencia ────────────────────────────────────────────────
const OUR_PRICE     = 29;
const AGENDAPRO_PPE = 49;
const RESERVIO_BASE = 31;
const RESERVIO_PPS  = 26.25;

// ─── 1. Tabla de comparativa de estética ─────────────────────────────────────
describe('buildPricingTable – tabla comparativa estética', () => {
  const table = buildPricingTable({
    ourMonthly:   OUR_PRICE,
    agendaproPPE: AGENDAPRO_PPE,
    reservioBase: RESERVIO_BASE,
    reservioPPS:  RESERVIO_PPS,
  });

  it('genera 3 filas para tamaños [1, 3, 5]', () => {
    assert.equal(table.length, 3);
  });

  it('nuestro precio es siempre 29€ sin importar nº de empleados', () => {
    for (const row of table) assert.equal(row.agendadereservas, OUR_PRICE);
  });

  it('AgendaPro: precio × nº empleados exacto', () => {
    assert.equal(table[0].agendapro, 49);   // 1 empleado
    assert.equal(table[1].agendapro, 147);  // 3 empleados
    assert.equal(table[2].agendapro, 245);  // 5 empleados
  });

  it('Reservio: base + (n-1) × price_per_staff redondeado — valores exactos', () => {
    assert.equal(table[0].reservio, 31);  // 31 + 0 = 31
    assert.equal(table[1].reservio, 84);  // 31 + 2×26.25 = 83.5 → 84
    assert.equal(table[2].reservio, 136); // 31 + 4×26.25 = 136
  });

  it('ahorro anual vs AgendaPro es correcto (diferencia mensual × 12)', () => {
    assert.equal(table[0].savingVsAgendaproAnnual, (49  - 29) * 12); // 240
    assert.equal(table[1].savingVsAgendaproAnnual, (147 - 29) * 12); // 1.416
    assert.equal(table[2].savingVsAgendaproAnnual, (245 - 29) * 12); // 2.592
  });

  it('ningún ahorro es negativo (siempre somos más baratos que AgendaPro)', () => {
    for (const row of table) assert.ok(row.savingVsAgendaproAnnual > 0);
  });

  it('siempre somos más baratos que AgendaPro en cuota mensual', () => {
    for (const row of table) assert.ok(row.agendadereservas < row.agendapro);
  });
});

// ─── 2. annualSaving – cálculo de ahorro anual (data-price-saving-annual) ────
describe('annualSaving – ahorro anual en banners comparativos', () => {
  it('(147 - 29) × 12 = 1.416€ — caso peluquerías vs AgendaPro', () => {
    assert.equal(annualSaving(29, 147), 1416);
  });

  it('(49 - 29) × 12 = 240€ — 1 empleado', () => {
    assert.equal(annualSaving(29, 49), 240);
  });

  it('(245 - 29) × 12 = 2.592€ — 5 empleados vs AgendaPro', () => {
    assert.equal(annualSaving(29, 245), 2592);
  });

  it('restaurantes (39€) vs TheFork (~175€): (175 - 39) × 12 = 1.632€', () => {
    assert.equal(annualSaving(39, 175), 1632);
  });

  it('el resultado es siempre positivo cuando nuestro precio es menor', () => {
    assert.ok(annualSaving(29, 147) > 0);
    assert.ok(annualSaving(39, 175) > 0);
    assert.ok(annualSaving(29, 50) > 0); // turismo
  });

  it('si somos más caros, el resultado es negativo (sin subsidio)', () => {
    assert.ok(annualSaving(100, 50) < 0);
  });
});

// ─── 3. resolvePricing – merge API + fallbacks ────────────────────────────────
describe('resolvePricing – merge datos de API con valores por defecto', () => {
  it('usa fallbacks completos cuando la API devuelve null', () => {
    const { pricing, competitors } = resolvePricing(null, DEFAULT_PRICING, DEFAULT_COMPETITORS);
    assert.equal(pricing.service_business.monthly, 29);
    assert.equal(pricing.restaurant.monthly, 39);
    assert.equal(competitors.agendapro.price_per_employee, 49);
    assert.equal(competitors.reservio.base_price, 31);
  });

  it('override correcto cuando la API sube nuestro precio', () => {
    const apiData = {
      pricing:     { service_business: { monthly: 32, yearly: 320 } },
      competitors: {},
    };
    const { pricing } = resolvePricing(apiData, DEFAULT_PRICING, DEFAULT_COMPETITORS);
    assert.equal(pricing.service_business.monthly, 32);
    assert.equal(pricing.restaurant.monthly, 39); // sin cambiar
  });

  it('override de competitor mantiene otros del fallback', () => {
    const apiData = {
      pricing:     {},
      competitors: { agendapro: { price_per_employee: 55 } },
    };
    const { competitors } = resolvePricing(apiData, DEFAULT_PRICING, DEFAULT_COMPETITORS);
    assert.equal(competitors.agendapro.price_per_employee, 55); // actualizado
    assert.equal(competitors.reservio.base_price, 31);           // fallback intacto
  });

  it('merge no pierde claves de fallback no presentes en apiData.pricing', () => {
    const apiData = { pricing: { service_business: { monthly: 25, yearly: 250 } } };
    const { pricing } = resolvePricing(apiData, DEFAULT_PRICING, DEFAULT_COMPETITORS);
    assert.equal(pricing.addon_whatsapp.monthly, 28);
    assert.equal(pricing.restaurant.monthly, 39);
    assert.equal(pricing.tourism_activities.monthly, 29);
  });

  it('respuesta sin competitors mantiene fallback completo', () => {
    const apiData = { pricing: {} };
    const { competitors } = resolvePricing(apiData, DEFAULT_PRICING, DEFAULT_COMPETITORS);
    assert.equal(competitors.agendapro.price_per_employee, 49);
    assert.equal(competitors.reservio.price_per_staff, 26.25);
  });
});

// ─── 4. DEFAULT_PRICING – integridad de valores actuales de la BD ─────────────
describe('DEFAULT_PRICING – valores actuales en system_settings', () => {
  it('service_business.monthly = 29€', () => {
    assert.equal(DEFAULT_PRICING.service_business.monthly, 29);
  });

  it('restaurant.monthly = 39€', () => {
    assert.equal(DEFAULT_PRICING.restaurant.monthly, 39);
  });

  it('tourism_activities.monthly = 29€', () => {
    assert.equal(DEFAULT_PRICING.tourism_activities.monthly, 29);
  });

  it('addon_whatsapp.monthly = 28€', () => {
    assert.equal(DEFAULT_PRICING.addon_whatsapp.monthly, 28);
  });

  it('yearly equivale a 10 meses (descuento ~17%)', () => {
    // Plan anual = 10 meses pagados
    assert.equal(DEFAULT_PRICING.service_business.yearly,
                 DEFAULT_PRICING.service_business.monthly * 10);
    assert.equal(DEFAULT_PRICING.restaurant.yearly,
                 DEFAULT_PRICING.restaurant.monthly * 10);
    assert.equal(DEFAULT_PRICING.tourism_activities.yearly,
                 DEFAULT_PRICING.tourism_activities.monthly * 10);
  });

  it('addon_whatsapp.yearly equivale a 10 meses', () => {
    assert.equal(DEFAULT_PRICING.addon_whatsapp.yearly,
                 DEFAULT_PRICING.addon_whatsapp.monthly * 10);
  });

  it('módulos de pago: asistente de voz, facturación y bandeja de correo', () => {
    assert.deepEqual(DEFAULT_PRICING.addon_voice_assistant,     { monthly: 29, yearly: 290 });
    assert.deepEqual(DEFAULT_PRICING.addon_invoicing,           { monthly: 29, yearly: 290 });
    assert.deepEqual(DEFAULT_PRICING.addon_invoicing_certified, { monthly: 42, yearly: 420 });
    assert.deepEqual(DEFAULT_PRICING.addon_email_inbox,         { monthly: 29, yearly: 290 });
  });

  it('motor de reservas online: 30€/mes y anual de 11 meses (1 mes gratis)', () => {
    assert.deepEqual(DEFAULT_PRICING.addon_booking_engine, { monthly: 30, yearly: 330 });
    assert.equal(DEFAULT_PRICING.addon_booking_engine.yearly,
                 DEFAULT_PRICING.addon_booking_engine.monthly * 11);
  });

  it('widget de reservas y dominio propio no tienen coste', () => {
    assert.deepEqual(DEFAULT_PRICING.addon_booking_widget, { monthly: 0, yearly: 0 });
    assert.deepEqual(DEFAULT_PRICING.addon_custom_domain,  { monthly: 0, yearly: 0 });
  });

  it('el anual equivale a 10 meses en todo salvo el motor de reservas', () => {
    for (const [key, price] of Object.entries(DEFAULT_PRICING)) {
      if (key === 'addon_booking_engine') continue;
      assert.equal(price.yearly, price.monthly * 10, key);
    }
  });
});

// ─── 5. DEFAULT_COMPETITORS – coherencia de datos ─────────────────────────────
describe('DEFAULT_COMPETITORS – integridad de datos de competidores', () => {
  it('AgendaPro price_per_employee = 49€', () => {
    assert.equal(DEFAULT_COMPETITORS.agendapro.price_per_employee, 49);
  });

  it('Reservio base_price = 31€', () => {
    assert.equal(DEFAULT_COMPETITORS.reservio.base_price, 31);
  });

  it('Reservio price_per_staff = 26.25€', () => {
    assert.equal(DEFAULT_COMPETITORS.reservio.price_per_staff, 26.25);
  });

  it('Reservio 5 empleados = 136€ exactos con price_per_staff correcto', () => {
    const { base_price, price_per_staff } = DEFAULT_COMPETITORS.reservio;
    assert.equal(Math.round(base_price + (5 - 1) * price_per_staff), 136);
  });
});

// ─── 6. buildPricingTable con tamaños custom ──────────────────────────────────
describe('buildPricingTable – tamaños de equipo custom', () => {
  it('funciona con tamaños [2, 4, 6]', () => {
    const table = buildPricingTable({
      ourMonthly: 29, agendaproPPE: 49,
      reservioBase: 31, reservioPPS: 26.25,
      sizes: [2, 4, 6],
    });
    assert.equal(table.length, 3);
    assert.equal(table[0].agendapro, 98);  // 49 × 2
    assert.equal(table[1].agendapro, 196); // 49 × 4
    assert.equal(table[2].agendapro, 294); // 49 × 6
  });

  it('nuestro precio es siempre flat independientemente del tamaño', () => {
    const table = buildPricingTable({
      ourMonthly: 29, agendaproPPE: 49,
      reservioBase: 31, reservioPPS: 26.25,
      sizes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    });
    for (const row of table) assert.equal(row.agendadereservas, 29);
  });
});
