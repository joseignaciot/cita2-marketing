-- LOCAL ONLY. Demo catalog, clients and appointments for one service-business sector tenant.
-- Built by capture.mjs: _helpers.sql of cita2 (scripts/demo-seed) is inlined where marked, and
-- psql variables: slug, asof, cfg (the sector's JSON from sectors.json).
\set ON_ERROR_STOP on
BEGIN;
-- @helpers
SELECT pg_temp.d_begin('service_business');
CREATE TEMP TABLE d_cfg AS SELECT :'cfg'::jsonb AS c;

DO $$
DECLARE
  v_tid uuid := (SELECT tenant_id FROM d_ctx);
  c jsonb := (SELECT c FROM d_cfg);
  v_today date := pg_temp.d_today();
  v_now timestamptz := pg_temp.d_now();
  x jsonb; i int; w int; d int; win int; n int := 0; s int; v_cnt int;
  v_cursor timestamptz; v_end timestamptz; v_ws_end timestamptz; v_id uuid; v_client uuid;
  v_status text; v_r float8; v_src text; v_dur int; v_price numeric; v_created timestamptz;
  v_dows int[] := ARRAY[1,2,3,4,5,6];
  v_fn text[] := ARRAY['María','Carmen','Lucía','Paula','Laura','Marta','Elena','Sara','Andrea','Cristina',
    'Javier','Daniel','Pablo','Álvaro','Sergio','Adrián','Diego','Rubén','Iván','Óscar',
    'Ainhoa','Itziar','Leire','Maite','Nerea','Amaia','Uxue','Garazi','Naiara','Beatriz'];
  v_ln text[] := ARRAY['García','Fernández','González','Rodríguez','López','Martínez','Sánchez','Pérez','Gómez','Martín',
    'Jiménez','Ruiz','Hernández','Díaz','Moreno','Muñoz','Álvarez','Romero','Alonso','Gutiérrez',
    'Navarro','Torres','Aguirre','Etxeberria','Urrutia','Zubiri','Arrieta','Ibarra','Lasa','Otegi','Blanco','Molina','Ortega'];
  v_first text; v_last text; v_email text;
  v_colors text[] := ARRAY['#2563EB','#059669','#0D9488','#DC2626','#0891B2','#DB2777','#7C3AED'];
BEGIN
  DELETE FROM public.service_packs WHERE tenant_id = v_tid;
  DELETE FROM public.services WHERE tenant_id = v_tid;
  DELETE FROM public.workstations WHERE tenant_id = v_tid;
  DELETE FROM public.business_hours WHERE tenant_id = v_tid;
  INSERT INTO public.business_hours (tenant_id, day_of_week, open_time, close_time, open_time_2, close_time_2, is_closed)
  SELECT v_tid, g, '09:00', CASE WHEN g = 6 THEN '14:00'::time ELSE '14:00'::time END,
         CASE WHEN g BETWEEN 1 AND 5 THEN '15:30'::time END, CASE WHEN g BETWEEN 1 AND 5 THEN '20:00'::time END, g = 0
  FROM generate_series(0, 6) g;

  UPDATE public.business_info SET name = c->>'name', address = c->>'address', city = c->>'city', postal_code = '20005',
    phone = '+34 943 000 120', country = 'España', timezone = 'Europe/Madrid', default_currency = 'EUR',
    default_language = 'es', privacy_mode_enabled = false, hide_prices_for_owner = false
  WHERE tenant_id = v_tid;

  FOR i IN 0..jsonb_array_length(c->'pros') - 1 LOOP
    x := c->'pros'->i;
    INSERT INTO public.workstations (id, tenant_id, name, description, is_active, display_order, color)
    VALUES (pg_temp.d_id('ws:' || i), v_tid, x->>0, x->>1, true, i + 1, x->>2);
  END LOOP;
  FOR i IN 0..jsonb_array_length(c->'services') - 1 LOOP
    x := c->'services'->i;
    INSERT INTO public.services (id, tenant_id, name, description, duration, price, currency, icon, color, display_order, is_active, is_visible, allow_public_booking)
    VALUES (pg_temp.d_id('svc:' || i), v_tid, x->>0, x->>1, (x->>2)::int, (x->>3)::numeric, 'EUR', x->>4, v_colors[i + 1], i + 1, true, true, true);
  END LOOP;

  INSERT INTO public.tenant_modules (tenant_id, module_key, enabled)
  VALUES (v_tid, 'booking_engine', true), (v_tid, 'booking_widget', true), (v_tid, 'payments', true)
  ON CONFLICT (tenant_id, module_key) DO UPDATE SET enabled = true;

  FOR i IN 1..260 LOOP
    v_first := v_fn[1 + (i - 1) % 30];
    v_last := v_ln[1 + ((i * 7) % 33)] || ' ' || v_ln[1 + ((i * 11 + 3 + i / 33) % 33)];
    v_email := pg_temp.d_ascii(v_first) || '.' || pg_temp.d_ascii(split_part(v_last, ' ', 1)) || i || '@example.com';
    v_created := pg_temp.d_ts(pg_temp.d_arrival(i, 260, -125), '11:00');
    INSERT INTO public.clients (id, tenant_id, first_name, last_name, phone, email, email_bounced_address, email_bounced_at,
      birthday, preferred_channel, preferred_language, marketing_consent, marketing_consent_at, marketing_consent_language, created_at)
    VALUES (pg_temp.d_id('client:' || i), v_tid, v_first, v_last, pg_temp.d_phone('p:' || i, i), v_email, v_email, v_created,
      date '1965-01-01' + floor(pg_temp.d_rnd('b:' || i) * 14000)::int,
      CASE WHEN i % 3 = 0 THEN 'email' ELSE 'whatsapp' END, 'es', i % 4 <> 0, v_created, 'es', v_created);
  END LOOP;

  FOR d IN -120..12 LOOP
    CONTINUE WHEN extract(dow FROM v_today + d)::int = 0;
    FOR w IN 0..jsonb_array_length(c->'pros') - 1 LOOP
      v_cnt := jsonb_array_length(c->'pros'->w->3);
      FOR win IN 1..2 LOOP
        CONTINUE WHEN win = 2 AND extract(dow FROM v_today + d)::int = 6;
        v_cursor := pg_temp.d_ts(d, CASE WHEN win = 1 THEN '09:00' ELSE '15:30' END);
        v_ws_end := pg_temp.d_ts(d, CASE WHEN win = 1 THEN '14:00' ELSE '20:00' END);
        IF d = 0 AND win = 1 THEN v_cursor := v_cursor + ((w % 3) * 15 || ' minutes')::interval; END IF;
        WHILE v_cursor < v_ws_end LOOP
          n := n + 1;
          IF pg_temp.d_rnd('fill:' || n) > (CASE WHEN d = 0 THEN 0.93 WHEN d < 0 THEN 0.62 + 0.2 * (1 + d / 120.0) ELSE greatest(0.3, 0.7 - 0.04 * d) END) THEN
            v_cursor := v_cursor + interval '30 minutes'; CONTINUE;
          END IF;
          s := (c->'pros'->w->3->>(floor(pg_temp.d_rnd('svc:' || n) * v_cnt)::int))::int;
          v_dur := (c->'services'->s->>2)::int;
          v_price := (c->'services'->s->>3)::numeric;
          v_end := v_cursor + (v_dur || ' minutes')::interval;
          IF v_end > v_ws_end THEN v_cursor := v_cursor + interval '30 minutes'; CONTINUE; END IF;
          v_id := pg_temp.d_id('apt:' || n);
          v_client := pg_temp.d_pick_client('cl:' || n, 260, 1.05, false, d, -125, 0.10);
          -- On the day shown nobody appears twice (a random pick can book one client in two overlapping slots).
          IF d = 0 THEN v_client := pg_temp.d_id('client:' || (1 + (n * 37) % 260)); END IF;
          v_r := pg_temp.d_rnd('st:' || n);
          v_src := (ARRAY['online','online','phone','manual'])[1 + floor(pg_temp.d_rnd('src:' || n) * 4)::int];
          IF v_end <= v_now THEN v_status := CASE WHEN v_r < 0.04 THEN 'cancelled' WHEN v_r < 0.06 THEN 'no_show' ELSE 'completed' END;
          ELSIF v_cursor <= v_now THEN v_status := 'in_progress';
          ELSE v_status := CASE WHEN v_r < 0.08 THEN 'pending' WHEN v_r < 0.2 THEN 'scheduled' ELSE 'confirmed' END;
          END IF;
          v_created := least(v_cursor - ((1 + floor(pg_temp.d_rnd('cr:' || n) * 10)) || ' days')::interval,
                             v_now - (floor(pg_temp.d_rnd('cr2:' || n) * 4000) || ' minutes')::interval);
          INSERT INTO public.appointments (id, tenant_id, client_id, workstation_id, start_time, end_time, status, payment_status,
            total_amount, deposit_paid, reservation_source, client_language, notes, created_at, cancelled_at, cancelled_by, no_show,
            reminder_status, reminder_channel, reminder_sent_at)
          VALUES (v_id, v_tid, v_client, pg_temp.d_id('ws:' || w), v_cursor, v_end, v_status,
            CASE WHEN v_status = 'completed' THEN 'paid' ELSE 'unpaid' END, v_price, CASE WHEN v_status = 'completed' THEN v_price ELSE 0 END,
            v_src, 'es',
            CASE WHEN pg_temp.d_rnd('note:' || n) < 0.14 THEN c->'notes'->>(floor(pg_temp.d_rnd('note2:' || n) * jsonb_array_length(c->'notes'))::int) END,
            v_created, CASE WHEN v_status = 'cancelled' THEN v_cursor - interval '30 hours' END,
            CASE WHEN v_status = 'cancelled' THEN 'client' END, v_status = 'no_show',
            CASE WHEN v_status <> 'cancelled' AND v_cursor <= v_now + interval '24 hours' THEN 'sent' ELSE 'pending' END,
            CASE WHEN v_cursor <= v_now + interval '24 hours' THEN (ARRAY['whatsapp','email'])[1 + n % 2] END,
            CASE WHEN v_cursor <= v_now + interval '24 hours' THEN least(v_cursor - interval '24 hours', v_now) END);
          INSERT INTO public.appointment_services (appointment_id, service_id, tenant_id, duration, price)
          VALUES (v_id, pg_temp.d_id('svc:' || s), v_tid, v_dur, v_price);
          IF v_status = 'completed' THEN
            IF v_price > 0 THEN
              INSERT INTO public.appointment_payments (tenant_id, appointment_id, amount, payment_date, payment_method)
              VALUES (v_tid, v_id, v_price, v_end, (ARRAY['card','card','cash','transfer'])[1 + n % 4]);
            END IF;
            INSERT INTO public.service_history (client_id, service_id, tenant_id, date, duration, appointment_id)
            VALUES (v_client, pg_temp.d_id('svc:' || s), v_tid, v_cursor, v_dur, v_id);
          END IF;
          v_cursor := v_end + (CASE WHEN pg_temp.d_rnd('gap:' || n) < 0.7 THEN 0 ELSE 30 END || ' minutes')::interval;
        END LOOP;
      END LOOP;
    END LOOP;
  END LOOP;

  UPDATE public.clients cl SET created_at = least(cl.created_at, m.first_seen - interval '2 days')
  FROM (SELECT client_id, min(created_at) AS first_seen FROM public.appointments WHERE tenant_id = v_tid GROUP BY client_id) m
  WHERE cl.id = m.client_id AND cl.tenant_id = v_tid;

  INSERT INTO public.messages_sent (id, tenant_id, client_id, appointment_id, channel, status, trigger_type, recipient, subject, content, sent_at, created_at)
  SELECT pg_temp.d_id('msg:' || a.id || k.kind), v_tid, a.client_id, a.id, ch.channel, 'success', k.kind,
    CASE WHEN ch.channel = 'email' THEN cl.email ELSE cl.phone END,
    CASE WHEN ch.channel = 'email' THEN CASE WHEN k.kind = 'reminder' THEN 'Recordatorio de tu cita' ELSE 'Tu cita está confirmada' END END,
    CASE WHEN k.kind = 'reminder'
      THEN 'Hola ' || cl.first_name || ', te recordamos tu cita de mañana a las ' || to_char(a.start_time AT TIME ZONE 'Europe/Madrid', 'HH24:MI') || '. ¡Te esperamos!'
      ELSE 'Hola ' || cl.first_name || ', tu cita del ' || to_char(a.start_time AT TIME ZONE 'Europe/Madrid', 'DD/MM') || ' a las ' || to_char(a.start_time AT TIME ZONE 'Europe/Madrid', 'HH24:MI') || ' está confirmada.' END,
    least(CASE WHEN k.kind = 'reminder' THEN a.start_time - interval '24 hours' ELSE a.created_at END, v_now),
    least(CASE WHEN k.kind = 'reminder' THEN a.start_time - interval '24 hours' ELSE a.created_at END, v_now)
  FROM public.appointments a
  JOIN public.clients cl ON cl.id = a.client_id
  CROSS JOIN (VALUES ('booking_confirmation'), ('reminder')) AS k(kind)
  CROSS JOIN LATERAL (SELECT CASE WHEN cl.preferred_channel = 'email' THEN 'email' ELSE 'whatsapp' END AS channel) ch
  WHERE a.tenant_id = v_tid AND a.status <> 'cancelled' AND a.start_time BETWEEN v_now - interval '30 days' AND v_now + interval '1 day'
    AND (k.kind = 'booking_confirmation' OR a.start_time - interval '24 hours' <= v_now);
END $$;
COMMIT;
