begin;

alter table public.projects
  drop constraint if exists projects_subject_check;
alter table public.projects
  add constraint projects_subject_check
  check (subject in (
    'Biology',
    'Chemistry',
    'Computer',
    'Computer Science',
    'Gaza & Palestine',
    'Geography',
    'History',
    'Islamiyat',
    'Maths',
    'Mathematics',
    'Other',
    'Pakistan Studies',
    'Physics',
    'Science'
  ));

create or replace function public.admin_add_project(
  p_title text,
  p_subject text,
  p_campus text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_slug_base text;
  v_slug text;
  v_suffix integer := 2;
  v_display_order integer;
begin
  if auth.uid() is null or not exists (
    select 1
      from public.admin_users
      where user_id = auth.uid()
  ) then
    raise exception 'Admin access required.';
  end if;

  v_title := pg_catalog.btrim(p_title);
  if v_title is null or v_title = '' or pg_catalog.length(v_title) > 120 then
    raise exception 'Project title must be between 1 and 120 characters.';
  end if;

  if p_subject is null or p_subject not in (
    'Biology',
    'Chemistry',
    'Computer',
    'Computer Science',
    'Gaza & Palestine',
    'Geography',
    'History',
    'Islamiyat',
    'Maths',
    'Mathematics',
    'Other',
    'Pakistan Studies',
    'Physics',
    'Science'
  ) then
    raise exception 'Choose a valid project subject.';
  end if;

  if p_campus is null or p_campus not in ('Boys campus', 'Olevels Campus') then
    raise exception 'Choose a valid project campus.';
  end if;

  v_slug_base := pg_catalog.btrim(
    pg_catalog.lower(pg_catalog.regexp_replace(v_title, '[^a-zA-Z0-9]+', '-', 'g')),
    '-'
  );
  if v_slug_base = '' then
    v_slug_base := 'project';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('admin-project-slugs')
  );

  v_slug := v_slug_base;
  while exists (select 1 from public.projects where slug = v_slug) loop
    v_slug := v_slug_base || '-' || v_suffix::text;
    v_suffix := v_suffix + 1;
  end loop;

  select coalesce(pg_catalog.max(display_order), 0) + 1
    into v_display_order
    from public.projects;

  insert into public.projects (slug, title, subject, campus, display_order)
    values (v_slug, v_title, p_subject, p_campus, v_display_order);

  return v_slug;
end;
$$;

revoke all on function public.admin_add_project(text, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_add_project(text, text, text)
  to authenticated;

create temporary table project_catalog (
  slug text primary key,
  title text not null,
  subject text not null,
  campus text not null,
  display_order integer not null
) on commit drop;

insert into project_catalog (slug, title, subject, campus, display_order) values
  ('boys-science-life-cycle-of-a-butterfly-a-frog-and-a-chicken', 'Life Cycle of a Butterfly, a Frog and a Chicken', 'Science', 'Boys campus', 1),
  ('boys-science-states-of-matter-solid-liquid-and-gas', 'States of Matter: Solid, Liquid and Gas', 'Science', 'Boys campus', 2),
  ('boys-science-the-solar-system-planets-in-order', 'The Solar System: Planets in Order', 'Science', 'Boys campus', 3),
  ('boys-science-the-water-cycle', 'The Water Cycle', 'Science', 'Boys campus', 4),
  ('boys-science-solar-and-lunar-eclipse', 'Solar and Lunar Eclipse', 'Science', 'Boys campus', 5),
  ('boys-science-water-purification-and-sewage-treatment-plant', 'Water Purification and Sewage Treatment Plant', 'Science', 'Boys campus', 6),
  ('boys-biology-recongnizing-finger-print-pattrens', 'Recongnizing Finger Print Pattrens', 'Biology', 'Boys campus', 7),
  ('boys-physics-simple-electric-circuits', 'Simple Electric Circuits', 'Physics', 'Boys campus', 8),
  ('boys-physics-periscope', 'periscope', 'Physics', 'Boys campus', 9),
  ('boys-biology-measuring-lungs-capacity-by-spirometery-two-bottles', 'Measuring Lungs Capacity by Spirometery (two Bottles)', 'Biology', 'Boys campus', 10),
  ('boys-physics-electromagnet-construction-and-uses', 'Electromagnet: Construction and Uses', 'Physics', 'Boys campus', 11),
  ('boys-physics-wind-turbine-and-renewable-energy', 'Wind Turbine and Renewable Energy', 'Physics', 'Boys campus', 12),
  ('boys-physics-newton-s-laws-of-motion-with-balloon-cars', 'Newton''s Laws of Motion with Balloon Cars', 'Physics', 'Boys campus', 13),
  ('boys-physics-working-and-function-of-human-eye', 'Working and Function of Human Eye', 'Physics', 'Boys campus', 14),
  ('boys-physics-power-generation-by-water-wheel', 'Power Generation by Water Wheel', 'Physics', 'Boys campus', 15),
  ('boys-chemistry-acids-bases-and-natural-indicators', 'Acids, Bases and Natural Indicators', 'Chemistry', 'Boys campus', 16),
  ('boys-chemistry-reflection-refraction-diffration-of-light', 'Reflection,Refraction,Diffration of Light', 'Chemistry', 'Boys campus', 17),
  ('boys-biology-fuctions-of-human-skin', 'Fuctions of Human Skin', 'Biology', 'Boys campus', 18),
  ('boys-chemistry-electrochemical-cells-lemon-and-potato-batteries', 'Electrochemical Cells: Lemon and Potato Batteries', 'Chemistry', 'Boys campus', 19),
  ('boys-chemistry-working-and-function-of-microscope', 'Working and Function of Microscope', 'Chemistry', 'Boys campus', 20),
  ('boys-chemistry-fractional-distillation-of-crude-oil', 'Fractional Distillation of Crude Oil', 'Chemistry', 'Boys campus', 21),
  ('boys-physics-hydraulic-hand', 'Hydraulic Hand', 'Physics', 'Boys campus', 22),
  ('boys-biology-habitats-of-the-world-desert-ocean-forest-and-polar', 'Habitats of the World: Desert, Ocean, Forest and Polar', 'Biology', 'Boys campus', 23),
  ('boys-biology-human-digestive-system', 'Human Digestive System', 'Biology', 'Boys campus', 24),
  ('boys-biology-human-circulatory-system', 'Human Circulatory System', 'Biology', 'Boys campus', 25),
  ('boys-biology-human-respiratory-system', 'Human Respiratory System', 'Biology', 'Boys campus', 26),
  ('boys-biology-plant-cell-and-animal-cell-models', 'Plant Cell and Animal Cell Models', 'Biology', 'Boys campus', 27),
  ('boys-biology-photosynthesis-in-plants', 'Photosynthesis in Plants', 'Biology', 'Boys campus', 28),
  ('boys-biology-human-skeletal-and-muscular-system', 'Human Skeletal and Muscular System', 'Biology', 'Boys campus', 29),
  ('boys-biology-dna-double-helix-model', 'DNA Double Helix Model', 'Biology', 'Boys campus', 30),
  ('boys-biology-blood-components-and-blood-groups', 'Blood: Components and Blood Groups', 'Biology', 'Boys campus', 31),
  ('boys-biology-earth-quake-and-volcanic-erruption', 'Earth Quake and Volcanic Erruption', 'Biology', 'Boys campus', 32),
  ('boys-mathematics-fractions-with-everyday-objects', 'Fractions with Everyday Objects', 'Mathematics', 'Boys campus', 33),
  ('boys-mathematics-shapes-and-symmetry-around-us', 'Shapes and Symmetry Around Us', 'Mathematics', 'Boys campus', 34),
  ('boys-mathematics-parts-of-computer', 'Parts of Computer', 'Mathematics', 'Boys campus', 35),
  ('boys-mathematics-famous-websites-browsers-tags', 'Famous Websites/Browsers Tags', 'Mathematics', 'Boys campus', 36),
  ('boys-mathematics-generations-of-computer', 'Generations of Computer', 'Mathematics', 'Boys campus', 37),
  ('boys-mathematics-light-sensor-keyboard', 'Light Sensor Keyboard', 'Mathematics', 'Boys campus', 38),
  ('boys-mathematics-network-topologies', 'Network Topologies', 'Mathematics', 'Boys campus', 39),
  ('boys-mathematics-lan-wan-internet', 'LAN & WAN internet', 'Mathematics', 'Boys campus', 40),
  ('boys-mathematics-robotic-car', 'ROBOTIC CAR', 'Mathematics', 'Boys campus', 41),
  ('boys-mathematics-firewall-network-security-system', 'Firewall: Network Security System', 'Mathematics', 'Boys campus', 42),
  ('boys-computer-science-translocomotive-truck', 'Translocomotive Truck', 'Computer Science', 'Boys campus', 43),
  ('boys-computer-science-best-ai-tools', 'Best AI tools', 'Computer Science', 'Boys campus', 44),
  ('boys-computer-science-cyber-security-awareness', 'Cyber Security & Awareness', 'Computer Science', 'Boys campus', 45),
  ('boys-computer-science-v-r-glasses', 'V.R Glasses', 'Computer Science', 'Boys campus', 46),
  ('boys-computer-science-smart-watering-plant', 'Smart Watering Plant', 'Computer Science', 'Boys campus', 47),
  ('boys-computer-science-legos', 'Legos', 'Computer Science', 'Boys campus', 48),
  ('boys-computer-science-games-on-scratch', 'Games on Scratch', 'Computer Science', 'Boys campus', 49),
  ('boys-islamiyat-battle-of-badr-17-ramadan-2-ah', 'Battle of Badr (17 Ramadan, 2 AH)', 'Islamiyat', 'Boys campus', 50),
  ('boys-islamiyat-life-of-the-prophet-early-years-in-makkah', 'Life of the Prophet: Early Years in Makkah', 'Islamiyat', 'Boys campus', 51),
  ('boys-islamiyat-migrations-in-early-islam-abyssinia-and-madinah', 'Migrations in Early Islam: Abyssinia and Madinah', 'Islamiyat', 'Boys campus', 52),
  ('boys-islamiyat-hajj-the-journey-and-the-rites', 'Hajj: The Journey and the Rites', 'Islamiyat', 'Boys campus', 53),
  ('boys-islamiyat-the-year-of-the-elephant-am-al-fil', 'The Year of the Elephant (Am al-Fil)', 'Islamiyat', 'Boys campus', 54),
  ('boys-islamiyat-hijrah-the-journey-to-madinah', 'Hijrah: The Journey to Madinah', 'Islamiyat', 'Boys campus', 55),
  ('boys-islamiyat-preservation-of-the-holy-quran', 'Preservation of the Holy Quran', 'Islamiyat', 'Boys campus', 56),
  ('boys-islamiyat-waqia-e-mi-raj-the-night-journey-isra-and-mi-raj', 'Waqia-e-Mi''raj: The Night Journey (Isra and Mi''raj)', 'Islamiyat', 'Boys campus', 57),
  ('boys-islamiyat-books-of-hadith-sahih-al-bukhari-and-sahih-muslim', 'Books of Hadith: Sahih al-Bukhari and Sahih Muslim', 'Islamiyat', 'Boys campus', 58),
  ('boys-islamiyat-tajweed-made-easy', 'Tajweed Made Easy', 'Islamiyat', 'Boys campus', 59),
  ('boys-islamiyat-rights-of-parents-in-islam-birr-al-walidayn', 'Rights of Parents in Islam (Birr al-Walidayn)', 'Islamiyat', 'Boys campus', 60),
  ('boys-islamiyat-the-first-revelation-cave-of-hira-and-surah-al-alaq', 'The First Revelation: Cave of Hira and Surah Al-Alaq', 'Islamiyat', 'Boys campus', 61),
  ('boys-islamiyat-the-last-sermon-khutbat-al-wada-at-arafat', 'The Last Sermon (Khutbat al-Wada) at Arafat', 'Islamiyat', 'Boys campus', 62),
  ('boys-islamiyat-notable-islamic-events-dar-al-arqam-to-the-conquest-of-makkah', 'Notable Islamic Events: Dar al-Arqam to the Conquest of Makkah', 'Islamiyat', 'Boys campus', 63),
  ('boys-pakistan-studies-national-symbols-of-pakistan', 'National Symbols of Pakistan', 'Pakistan Studies', 'Boys campus', 64),
  ('boys-pakistan-studies-the-pakistan-movement-road-to-14-august-1947', 'The Pakistan Movement: Road to 14 August 1947', 'Pakistan Studies', 'Boys campus', 65),
  ('boys-history-mohenjo-daro-and-the-indus-valley-civilization', 'Mohenjo-daro and the Indus Valley Civilization', 'History', 'Boys campus', 66),
  ('boys-history-muslim-scientists-and-their-inventions', 'Muslim Scientists and Their Inventions', 'History', 'Boys campus', 67),
  ('boys-geography-pakistan-map-provinces-mountains-and-rivers', 'Pakistan Map: Provinces, Mountains and Rivers', 'Geography', 'Boys campus', 68),
  ('boys-geography-natural-resources-of-pakistan', 'Natural Resources of Pakistan', 'Geography', 'Boys campus', 69),
  ('boys-geography-floods-and-earthquakes-in-pakistan-causes-and-safety', 'Floods and Earthquakes in Pakistan: Causes and Safety', 'Geography', 'Boys campus', 70),
  ('boys-gaza-palestine-palestine-land-people-and-al-aqsa', 'Palestine: Land, People and Al-Aqsa', 'Gaza & Palestine', 'Boys campus', 71),
  ('boys-gaza-palestine-children-of-gaza-safety-health-and-education', 'Children of Gaza: Safety, Health and Education', 'Gaza & Palestine', 'Boys campus', 72),
  ('boys-gaza-palestine-gaza-and-the-genocide-convention-facts-evidence-and-international-law', 'Gaza and the Genocide Convention: Facts, Evidence and International Law', 'Gaza & Palestine', 'Boys campus', 73),
  ('boys-gaza-palestine-standing-with-gaza-dua-awareness-and-verified-relief', 'Standing with Gaza: Dua, Awareness and Verified Relief', 'Gaza & Palestine', 'Boys campus', 74),
  ('boys-gaza-palestine-from-balfour-to-gaza-a-timeline-of-palestine-1917-to-today', 'From Balfour to Gaza: A Timeline of Palestine, 1917 to Today', 'Gaza & Palestine', 'Boys campus', 75),
  ('boys-islamiyat-battle-of-uhud-shawwal-3-ah', 'Battle of Uhud (Shawwal, 3 AH)', 'Islamiyat', 'Boys campus', 76),
  ('boys-islamiyat-battle-of-the-trench-khandaq-5-ah', 'Battle of the Trench (Khandaq, 5 AH)', 'Islamiyat', 'Boys campus', 77),
  ('boys-islamiyat-battle-of-khaybar-7-ah', 'Battle of Khaybar (7 AH)', 'Islamiyat', 'Boys campus', 78),
  ('boys-islamiyat-battle-of-hunayn-8-ah', 'Battle of Hunayn (8 AH)', 'Islamiyat', 'Boys campus', 79),
  ('boys-islamiyat-mutah-and-tabuk-campaigns-on-the-byzantine-frontier', 'Mutah and Tabuk: Campaigns on the Byzantine Frontier', 'Islamiyat', 'Boys campus', 80),
  ('boys-history-bab-ul-islam-muhammad-bin-qasim-and-the-arrival-of-islam-in-sindh', 'Bab-ul-Islam: Muhammad bin Qasim and the Arrival of Islam in Sindh', 'History', 'Boys campus', 81),
  ('boys-history-the-conquest-of-constantinople-1453-sultan-muhammad-al-fatih', 'The Conquest of Constantinople (1453): Sultan Muhammad al-Fatih', 'History', 'Boys campus', 82),
  ('olevels-maths-clinometer', 'Clinometer', 'Maths', 'Olevels Campus', 83),
  ('olevels-maths-maths-theorem-park', 'Maths Theorem park', 'Maths', 'Olevels Campus', 84),
  ('olevels-maths-types-of-angles', 'Types Of Angles', 'Maths', 'Olevels Campus', 85),
  ('olevels-maths-parts-of-circle', 'Parts Of Circle', 'Maths', 'Olevels Campus', 86),
  ('olevels-maths-3d-model-of-geometrical-shapes', '3D Model Of Geometrical Shapes', 'Maths', 'Olevels Campus', 87),
  ('olevels-maths-geometric-park-and-clinometer', 'Geometric Park And Clinometer', 'Maths', 'Olevels Campus', 88),
  ('olevels-science-working-model-of-heart', 'Working model of heart', 'Science', 'Olevels Campus', 89),
  ('olevels-science-truss-bridge', 'Truss bridge', 'Science', 'Olevels Campus', 90),
  ('olevels-science-hydraulic-bridge', 'Hydraulic Bridge', 'Science', 'Olevels Campus', 91),
  ('olevels-science-automatic-file-extinguisher', 'Automatic file extinguisher', 'Science', 'Olevels Campus', 92),
  ('olevels-science-automatic-waste-segregation', 'Automatic waste segregation', 'Science', 'Olevels Campus', 93),
  ('olevels-science-water-filtration', 'Water filtration', 'Science', 'Olevels Campus', 94),
  ('olevels-science-projector', 'Projector', 'Science', 'Olevels Campus', 95),
  ('olevels-science-wind-energy', 'Wind energy', 'Science', 'Olevels Campus', 96),
  ('olevels-science-hydraulic-hand', 'Hydraulic hand', 'Science', 'Olevels Campus', 97),
  ('olevels-computer-roblox-game-nemesis', 'Roblox Game Nemesis', 'Computer', 'Olevels Campus', 98),
  ('olevels-computer-website-the-truth', 'Website- The Truth', 'Computer', 'Olevels Campus', 99),
  ('olevels-computer-sales-and-purchase-manager-website', 'Sales and Purchase Manager Website', 'Computer', 'Olevels Campus', 100),
  ('olevels-computer-chess-game', 'Chess Game', 'Computer', 'Olevels Campus', 101),
  ('olevels-computer-horror-school-game', 'Horror School Game', 'Computer', 'Olevels Campus', 102),
  ('olevels-computer-hologram', 'Hologram', 'Computer', 'Olevels Campus', 103),
  ('olevels-computer-you-and-mir', 'You and Mir', 'Computer', 'Olevels Campus', 104),
  ('olevels-computer-robot-doam', 'Robot Doam', 'Computer', 'Olevels Campus', 105),
  ('olevels-computer-e-commerce-website', 'E Commerce Website', 'Computer', 'Olevels Campus', 106);

insert into public.projects (slug, title, subject, campus, display_order)
  select slug, title, subject, campus, display_order
    from project_catalog
   where true
on conflict (slug) do update
  set title = excluded.title,
      subject = excluded.subject,
      campus = excluded.campus,
      display_order = excluded.display_order,
      is_active = true;

delete from public.votes as votes
  where not exists (
    select 1
      from project_catalog as catalog
      where catalog.slug = votes.project_slug
  );

delete from public.projects as projects
  where not exists (
    select 1
      from project_catalog as catalog
      where catalog.slug = projects.slug
  );

commit;
