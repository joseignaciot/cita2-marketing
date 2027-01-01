-- LOCAL ONLY. A fresh CI database has no business_type_configs rows, so the side menu falls back to a
-- truncated version. Content mirrors src/utils/seedConfigs.ts plus the menu migrations.
INSERT INTO public.business_type_configs (business_type, enabled_features, menu_structure)
SELECT t.type::public.business_type,
       '{"appointments":true,"clients":true,"statistics":true,"settings":true,"booking_engine":true}'::jsonb,
       ('[{"id":"dashboard","path":"/","icon":"LayoutDashboard","label":"nav.dashboard"},
          {"id":"calendar","path":"/appointments","icon":"Calendar","label":"nav.calendar"},' || t.extra_before || '
          {"id":"bookings","path":"/bookings","icon":"ClipboardList","label":"nav.allBookings"},
          {"id":"clients","path":"/clients","icon":"Users","label":"nav.clients"},
          {"id":"statistics","path":"/statistics","icon":"BarChart3","label":"nav.statistics"},
          {"id":"settings","path":"/settings","icon":"Settings","label":"nav.settings"},
          {"id":"motor-reservas","path":"external_booking","icon":"Globe","label":"nav.bookingEngine"}' || t.extra_after || ']')::jsonb
FROM (VALUES
  ('service_business', '', ''),
  ('restaurant', '{"id":"floor-plan","path":"/floor-plan","icon":"LayoutGrid","label":"nav.floorPlan"},',
     ',{"id":"restaurant-menu","path":"/restaurant-menu","icon":"UtensilsCrossed","label":"nav.restaurantMenu"}'),
  ('tourism_activities', '',
     ',{"id":"quote-requests","path":"/quote-requests","icon":"MessageSquareQuote","label":"nav.quoteRequests"},{"id":"quotes","path":"/quotes","icon":"FileText","label":"nav.quotes"}')
) AS t(type, extra_before, extra_after)
ON CONFLICT (business_type) DO UPDATE SET menu_structure = EXCLUDED.menu_structure, enabled_features = EXCLUDED.enabled_features;
