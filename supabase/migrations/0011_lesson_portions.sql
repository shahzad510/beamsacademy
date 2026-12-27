-- Alzua-lil-ilm 0011: the exact portion read in each lesson, for sabaq, sabqi,
-- manzil and tarjama, as { "sabaq": { "from": "13:5", "to": "13:9" }, ... }
-- (surah:ayah). Pages and lines are worked out in the app from the 16-line
-- Quran. Older lessons keep their typed notes. Safe to run more than once.
alter table public.lessons add column if not exists portions jsonb;
