-- Replace unsupported seed-style copy for the currently active Dress Shirt.
-- This migration is intentionally not applied until the owner approves the content update.
update public.products
set
  description_en = 'Men''s black formal dress shirt. Colour: black. Available sizes: S, M, L, XL and XXL.',
  description_ur = 'مردانہ سیاہ فارمل ڈریس شرٹ۔ رنگ: سیاہ۔ دستیاب سائز: S، M، L، XL اور XXL۔',
  description_roman_ur = 'Mardon ki black formal dress shirt. Rang: black. Dastiyab sizes: S, M, L, XL aur XXL.',
  updated_at = now()
where id = '05af6534-af61-4354-b699-e29a327424c7'
  and name_en = 'Dress Shirt';
