-- Alzua-lil-ilm 0013: a personal line from the teacher on an award. Only people who
-- can already see the award can read it: it is not on the shared picture or the
-- public link. Safe to run more than once.
alter table public.awards add column if not exists note text check (char_length(note) <= 200);
