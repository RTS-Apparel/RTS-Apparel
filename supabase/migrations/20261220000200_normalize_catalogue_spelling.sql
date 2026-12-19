-- Normalize existing catalogue and banner spelling without changing category slugs.
update public.categories
set name_en = 'Shalwar Qameez'
where slug = 'shalwar-qamiz' and name_en = 'Shalwar Qamiz';

update public.banners
set title_en = replace(title_en, 'Broches', 'Brooches')
where title_en ilike '%Broches%';
