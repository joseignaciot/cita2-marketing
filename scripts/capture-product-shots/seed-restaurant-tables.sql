-- LOCAL ONLY. After demo-seed/restaurant.sql: gives the floor plan at 14:10 a readable mix of
-- occupied, reserved and free tables. psql variables: tenant, day.
\set ON_ERROR_STOP on
CREATE TEMP TABLE d_now_seated AS
SELECT a.id, t.name FROM public.appointments a JOIN public.restaurant_tables t ON t.id = a.table_id
WHERE a.tenant_id = :'tenant' AND (a.start_time AT TIME ZONE 'Europe/Madrid')::date = :'day'::date
  AND a.start_time < (:'day'::date + time '16:00') AT TIME ZONE 'Europe/Madrid'
  AND a.end_time > (:'day'::date + time '14:10') AT TIME ZONE 'Europe/Madrid';
UPDATE public.appointments SET status = 'cancelled', cancelled_at = start_time - interval '1 day', cancelled_by = 'client'
WHERE id IN (SELECT id FROM d_now_seated WHERE name IN ('S02', 'S04', 'S08', 'S09', 'T2', 'T5'));
UPDATE public.appointments a SET status = 'confirmed', cancelled_at = NULL, cancelled_by = NULL,
  start_time = (:'day'::date + time '14:45') AT TIME ZONE 'Europe/Madrid',
  end_time = (:'day'::date + time '16:15') AT TIME ZONE 'Europe/Madrid'
WHERE a.id IN (SELECT DISTINCT ON (name) id FROM d_now_seated WHERE name IN ('S02', 'S08') ORDER BY name, id);
