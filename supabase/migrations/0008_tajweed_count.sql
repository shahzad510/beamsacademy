-- Alzua-lil-ilm 0008: the register can count tajweed mistakes next to
-- mistakes and atkan (stops), for the daily and weekly summaries.
-- Safe to run more than once.
alter table public.lessons add column if not exists tajweed int check (tajweed is null or tajweed >= 0);
