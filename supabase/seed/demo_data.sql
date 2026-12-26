-- Alzua-lil-ilm: SAMPLE data, to see how the app looks with a full academy.
-- Every row made here is marked is_demo = true and shows a "Demo" tag in the app.
-- Remove it all any time with seed/remove_demo_data.sql. Real records are never touched.
-- Run after migrations 0001, 0002 and 0003. Running it twice is safe: it clears old demo rows first.

do $$
declare
  t_names text[] := array['Qari Abdul Rehman','Hafiz Usman Ghani','Ustadh Bilal Ahmed','Hafiza Ayesha Siddiqa'];
  t_subj  text[] := array['Hifz','Hifz','Nazra','Calligraphy'];
  c_names text[] := array['Hifz Group A (morning)','Hifz Group B (evening)','Nazra Beginners','Hifz Girls Group'];
  s_names text[] := array[
    'Abdullah Tariq','Hamza Saleem','Ibrahim Nadeem','Yusuf Kamran',
    'Ali Raza','Umar Farooq','Zaid Imran','Hassan Javed',
    'Ahmed Sohail','Bilal Asif','Saad Waqas','Taha Rizwan',
    'Fatima Noor','Maryam Aslam','Khadija Shafiq','Zainab Haroon'];
  s_father text[] := array[
    'Tariq Mehmood','Saleem Akhtar','Nadeem Iqbal','Kamran Shah',
    'Raza Hussain','Farooq Ahmed','Imran Qureshi','Javed Anwar',
    'Sohail Abbas','Asif Mahmood','Waqas Ali','Rizwan Haider',
    'Noor Muhammad','Aslam Pervez','Shafiq Rehman','Haroon Rashid'];
  surahs text[] := array['Al-Baqarah','Aal-e-Imran','An-Nisa','Al-Maidah','Al-Anam','Al-Araf','Al-Anfal','At-Tawbah','Yunus','Hud','Yusuf','Ar-Rad','Ibrahim','Al-Hijr','An-Nahl'];
  tid uuid[] := '{}'; cid uuid[] := '{}'; sid uuid;
  i int; d date; k int; skill float; para int; ln numeric; st text; r float; day_no int; total_lines numeric;
begin
  perform setseed(0.42);
  delete from public.students where is_demo;
  delete from public.classes  where is_demo;
  delete from public.teachers where is_demo;

  for i in 1..4 loop
    insert into public.teachers (name, subject, joined_on, is_demo, notes)
    values (t_names[i], t_subj[i], current_date - (400 + i*90), true, 'Demo data')
    returning id into sid; tid := tid || sid;
    insert into public.classes (name, teacher_id, timing, is_demo, notes)
    values (c_names[i], sid, case i when 1 then '7:00 to 11:00 AM' when 2 then '4:00 to 7:00 PM' when 3 then '3:00 to 5:00 PM' else '8:00 AM to 12:00 PM' end, true, 'Demo data')
    returning id into sid; cid := cid || sid;
  end loop;

  for i in 1..16 loop
    skill := 0.45 + random() * 0.5;                -- how strong this student is
    para  := case when (i-1)/4 = 2 then 0 else 1 + floor(random()*12)::int end;
    insert into public.students (name, father_name, age, class_id, admission_on, paras_done, is_demo, notes)
    values (s_names[i], s_father[i], 8 + floor(random()*6)::int, cid[(i-1)/4 + 1], current_date - (200 + floor(random()*500))::int, para, true, 'Demo data')
    returning id into sid;

    day_no := 0; total_lines := 0;
    for k in reverse 75..1 loop
      d := current_date - k;
      continue when extract(dow from d) = 5;       -- Friday off
      day_no := day_no + 1;
      r := random();
      st := case when r < 0.06 * (1.3 - skill) then 'absent' when r < 0.10 then 'leave' else 'present' end;
      if st <> 'present' then
        insert into public.lessons (student_id, lesson_date, status, remarks) values (sid, d, st, case st when 'leave' then 'Family event' else null end);
        continue;
      end if;
      ln := round((4 + skill * 9 + random() * 4 + day_no * 0.03)::numeric, 0);
      total_lines := total_lines + ln;
      insert into public.lessons (student_id, lesson_date, status,
        sabqi, sabqi_grade, sabaq_para, sabaq, lines, sabaq_grade,
        manzil, manzil_grade, tarjama, tarjama_grade, writing_done, writing_grade,
        mistakes, atkan, calligraphy, remarks)
      values (sid, d, 'present',
        'Last 5 pages', least(4, greatest(1, round(1.5 + skill*2.2 + random()*0.8 - 0.4)::int)),
        least(30, para + 1), surahs[1 + (day_no / 6 + i) % 15] || ' ' || (1 + day_no % 20) || '-' || (5 + day_no % 20),
        ln, least(4, greatest(1, round(1.4 + skill*2.4 + random()*0.8 - 0.4 + day_no*0.004)::int)),
        'Para ' || (1 + (day_no % greatest(1, para))), least(4, greatest(1, round(1.3 + skill*2.3 + random()*0.9 - 0.4)::int)),
        'Meaning of the new ayat', least(4, greatest(1, round(1.2 + skill*2.3 + random())::int)),
        random() < 0.75 + skill*0.2, least(4, greatest(1, round(1.5 + skill*2 + random())::int)),
        greatest(0, round(6 - skill*5 - day_no*0.03 + random()*3)::int), greatest(0, round(3 - skill*3 + random()*2)::int),
        round((4 + skill*4 + random()*2)::numeric, 0),
        case when random() < 0.1 then 'Very good effort today' when random() < 0.05 then 'Needs more revision at home' else null end);
    end loop;

    if para >= 1 then
      insert into public.awards (student_id, kind, title, para, awarded_on, is_public)
      values (sid, 'para', 'Completed Para ' || para, para, current_date - (5 + floor(random()*40))::int, true);
    end if;
    if skill > 0.75 then
      insert into public.awards (student_id, kind, title, awarded_on, is_public)
      values (sid, 'streak', '30 day streak', current_date - floor(random()*10)::int, true);
    end if;
  end loop;

  insert into public.holidays (holiday_date, name) values (current_date + 20, 'Sample holiday (demo)')
  on conflict do nothing;
end $$;
