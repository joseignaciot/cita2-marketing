/**
 * Creates one local demo tenant per marketing sector, seeds it and captures the product shots.
 * Run it through run.sh (see README.md). LOCAL ONLY: refuses any non-localhost URL.
 * Env: CITA2_DIR, ONLY=sector,sector, SKIP_SEED=1, TARGET_DATE=YYYY-MM-DD, OUT_DIR.
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const HERE = import.meta.dirname;
const CITA2 = process.env.CITA2_DIR;
const API = process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BASE = process.env.BASE_URL || 'http://localhost:4190';
for (const url of [API, BASE]) {
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url || '')) throw new Error(`localhost only, got ${url}`);
}
const { chromium } = createRequire(path.join(CITA2, 'package.json'))('@playwright/test');
const OUT = process.env.OUT_DIR || path.resolve(HERE, '../../src/assets/product');
fs.mkdirSync(OUT, { recursive: true });
const SECTORS = JSON.parse(fs.readFileSync(path.join(HERE, 'sectors.json'), 'utf8'));
const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(SECTORS);

// The day shown in the shots: a Thursday at least three days ahead.
const madridToday = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
const dayNumber = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86400000;
let target = process.env.TARGET_DATE;
if (!target) {
  let n = dayNumber(madridToday) + 3;
  while (new Date(n * 86400000).getUTCDay() !== 4) n += 1;
  target = new Date(n * 86400000).toISOString().slice(0, 10);
}
const OFFSET = dayNumber(target) - dayNumber(madridToday);
const HOUR = { service_business: '11:10', restaurant: '14:10', tourism_activities: '09:40' };

const psql = (input, vars = {}, flags = []) => execFileSync('docker', ['exec', '-i', 'cita2-ci-db-1', 'psql', '-U', 'postgres', '-d', 'postgres', '-q', '-v', 'ON_ERROR_STOP=1', ...flags,
  ...Object.entries(vars).flatMap(([k, v]) => ['-v', `${k}=${v}`])], { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });

async function rest(pathAndQuery, options = {}) {
  const response = await fetch(`${API}${pathAndQuery}`, { ...options, headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'content-type': 'application/json' } });
  const body = await response.text();
  if (!response.ok) throw new Error(`${options.method || 'GET'} ${pathAndQuery}: ${response.status} ${body}`);
  return body ? JSON.parse(body) : null;
}

async function ensureTenant(key, cfg) {
  const email = `demo-${key}@example.com`;
  const password = `Local-${randomUUID()}`;
  // The admin user list can fail on rows other test runs left behind, so look the id up in SQL.
  const id = psql(`SELECT id FROM auth.users WHERE email = '${email}';`, {}, ['-tA']).trim();
  let user = id ? { id } : null;
  if (user) await rest(`/auth/v1/admin/users/${user.id}`, { method: 'PUT', body: JSON.stringify({ password }) });
  else user = await rest('/auth/v1/admin/users', { method: 'POST', body: JSON.stringify({ email, password, email_confirm: true }) });
  let [link] = await rest(`/rest/v1/tenant_users?select=tenant_id&user_id=eq.${user.id}`);
  if (!link) {
    await rest('/rest/v1/rpc/register_business', { method: 'POST', body: JSON.stringify({
      p_user_id: user.id, p_business_name: cfg.name, p_email: `hola.${key}@example.com`, p_business_type: cfg.type, p_enable_menu_module: cfg.type === 'restaurant' }) });
    [link] = await rest(`/rest/v1/tenant_users?select=tenant_id&user_id=eq.${user.id}`);
  }
  const tid = link.tenant_id;
  psql(`UPDATE public.subscriptions SET status='active', current_period_end='2099-12-31', trial_ends_at=now() + interval '365 days' WHERE tenant_id='${tid}';
    UPDATE public.notification_settings SET whatsapp_api_enabled=false, sms_api_enabled=false, thank_you_enabled=false, feedback_survey_enabled=false, birthday_enabled=false, inactive_enabled=false WHERE tenant_id='${tid}';
    UPDATE public.tenants SET name=$q$${cfg.name}$q$ WHERE id='${tid}';
    UPDATE public.business_info SET show_prices_in_booking=true, onboarding_tables_done=true, onboarding_shifts_done=true, onboarding_notification_done=true, onboarding_policies_done=true, onboarding_staff_done=true, name=$q$${cfg.name}$q$, address=$q$${cfg.address}$q$, city=$q$${cfg.city}$q$ WHERE tenant_id='${tid}';`);
  const [tenant] = await rest(`/rest/v1/tenants?select=id,slug&id=eq.${tid}`);
  return { ...tenant, email, password };
}

function seed(cfg, tenant) {
  const repoSeed = path.join(CITA2, 'scripts/demo-seed');
  const helpers = fs.readFileSync(path.join(repoSeed, '_helpers.sql'), 'utf8');
  let sql;
  if (cfg.type === 'service_business') sql = fs.readFileSync(path.join(HERE, 'seed-service.sql'), 'utf8').replace('-- @helpers', () => helpers);
  else {
    sql = fs.readFileSync(path.join(repoSeed, cfg.type === 'restaurant' ? 'restaurant.sql' : 'tourism.sql'), 'utf8').replace('\\ir _helpers.sql', () => helpers);
    // The seed predates the removal of payments.gateway.
    sql = sql.replaceAll('payment_gateway, gateway, gateway_payment_id', 'payment_gateway, gateway_payment_id').replaceAll("'stripe', 'stripe',", "'stripe',");
    // The tourism seed thins out winter departures; a marketing shot needs a busy day.
    sql = sql.replace(/(FUNCTION pg_temp\.d_season[\s\S]*?\$\$)[\s\S]*?\$\$;/, (_, head) => `${head} SELECT 1.15::float8 $$;`);
  }
  psql(sql, { slug: tenant.slug, asof: `${OFFSET} ${HOUR[cfg.type]}`, cfg: JSON.stringify(cfg) });
  if (cfg.type === 'restaurant') psql(fs.readFileSync(path.join(HERE, 'seed-restaurant-tables.sql'), 'utf8'), { tenant: tenant.id, day: target });
}

const browser = await chromium.launch({ args: ['--lang=es-ES'] });

async function newPage(type, options, storageState) {
  const now = new Date(`${target}T${HOUR[type]}:00+01:00`);
  const context = await browser.newContext({ locale: 'es-ES', timezoneId: 'Europe/Madrid', colorScheme: 'light', reducedMotion: 'reduce', storageState, ...options });
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (!['localhost', '127.0.0.1'].includes(url.hostname)) return route.abort();
    // The page clock runs days ahead of the server: keep the session from looking expired.
    if (url.pathname.startsWith('/auth/v1/token')) {
      const response = await route.fetch();
      const body = await response.json();
      if (body.expires_at) body.expires_at = Math.floor(now.getTime() / 1000) + 3600;
      return route.fulfill({ response, json: body });
    }
    return route.continue();
  });
  // No push onboarding banner in the shots.
  await context.addInitScript(() => { delete window.PushManager; });
  const page = await context.newPage();
  await page.clock.setFixedTime(now);
  page.on('pageerror', (e) => console.log('  pageerror', e.message.slice(0, 200)));
  page.on('response', (r) => { if (r.status() >= 400) console.log('  http', r.status(), r.url().slice(0, 140)); });
  return page;
}

async function settle(page, ms = 1500) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForFunction(() => !/Cargando/.test(document.body.innerText), undefined, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(ms);
}

async function snap(page, name) {
  await settle(page);
  // Calendar prompt about the appointment that just finished: close it so the grid has room.
  const rebook = page.getByRole('button', { name: 'Reservar de nuevo' });
  for (let i = 0; i < 5 && await rebook.count(); i += 1) {
    await rebook.locator('xpath=following-sibling::button[1]').click();
    await page.waitForTimeout(800);
  }
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    // The amber dot on the refresh button is the same missing-realtime artefact.
    for (const el of document.querySelectorAll('button > span.absolute')) {
      if (/amber|orange|warning/.test(el.className)) el.style.display = 'none';
    }
    // Local stack has no realtime service: this notice is an environment artefact.
    for (const el of document.querySelectorAll('span, p, div')) {
      if (el.children.length === 0 && el.textContent?.trim() === 'Sin actualización en tiempo real') el.style.display = 'none';
    }
  });
  await page.mouse.move(1, 1);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  if (process.env.TEXT_DIR) fs.writeFileSync(path.join(process.env.TEXT_DIR, `${name}.txt`), await page.locator('body').innerText());
  console.log('captured', name);
}

psql(fs.readFileSync(path.join(HERE, 'seed-menu.sql'), 'utf8'));
console.log('target date', target, 'offset', OFFSET);
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

for (const key of only) {
  const cfg = SECTORS[key];
  console.log('==', key);
  try {
    const tenant = await ensureTenant(key, cfg);
    if (!process.env.SKIP_SEED) seed(cfg, tenant);

    const login = await newPage(cfg.type, DESKTOP);
    await login.goto(BASE);
    await login.getByLabel('Correo electrónico').fill(tenant.email);
    await login.locator('input[type="password"]').fill(tenant.password);
    await login.getByRole('button', { name: 'Iniciar sesión' }).click();
    await login.getByRole('button', { name: 'Cerrar sesión' }).waitFor({ timeout: 30000 });
    await settle(login);

    const route = { service_business: '/appointments', restaurant: '/floor-plan', tourism_activities: '/' }[cfg.type];
    await login.goto(`${BASE}${route}`);
    await snap(login, `${key}-panel`);

    if (key === 'peluquerias') {
      for (const [name, url] of [['home-estadisticas', '/statistics'], ['home-clientes', '/clients'], ['home-recordatorios', '/settings?tab=notifications']]) {
        await login.goto(`${BASE}${url}`);
        await settle(login);
        if (name === 'home-estadisticas') await login.getByRole('button', { name: 'Mes anterior' }).click();
        if (name === 'home-recordatorios') {
          await login.getByRole('heading', { name: /Recordatorio/ }).first().evaluate((el) => {
            el.scrollIntoView({ block: 'start' });
            for (let p = el.parentElement; p; p = p.parentElement) if (p.scrollTop) { p.scrollTop -= 90; break; }
          });
        }
        await snap(login, name);
      }
    }
    await login.context().close();

    const phone = await newPage(cfg.type, PHONE);
    await phone.goto(`${BASE}/${cfg.type === 'tourism_activities' ? 'tours' : 'book'}/${tenant.slug}`);
    await snap(phone, `${key}-reserva`);
    await phone.context().close();
  } catch (error) {
    console.log('FAILED', key, String(error.stderr || error.message).slice(0, 1500));
    process.exitCode = 1;
  }
}
await browser.close();
