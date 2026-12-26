-- Removes ONLY the sample data made by seed/demo_data.sql (rows with is_demo = true).
-- Their lessons and awards go with them. Real teachers, classes and students stay.
delete from public.students where is_demo;
delete from public.classes  where is_demo;
delete from public.teachers where is_demo;
delete from public.holidays where name = 'Sample holiday (demo)';
