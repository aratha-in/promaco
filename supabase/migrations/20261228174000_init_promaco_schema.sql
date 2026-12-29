-- Promaco initial schema for Supabase (Database, Storage, Realtime, RLS)

-- 1. Projects (publicly readable showcase)
create table if not exists public.projects (
  id bigint primary key generated always as identity,
  title text not null,
  type text not null,
  loc text not null,
  area text not null,
  year integer not null,
  img text not null
);

alter table public.projects enable row level security;
grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;

drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects"
  on public.projects for select to anon, authenticated
  using (true);

drop policy if exists "Authenticated can manage projects" on public.projects;
create policy "Authenticated can manage projects"
  on public.projects for all to authenticated
  using (true) with check (true);

-- 2. Testimonials (publicly readable)
create table if not exists public.testimonials (
  id bigint primary key generated always as identity,
  name text not null,
  loc text not null,
  role text not null,
  review text not null,
  rating integer not null check (rating between 1 and 5),
  img text not null
);

alter table public.testimonials enable row level security;
grant select on public.testimonials to anon, authenticated;
grant insert, update, delete on public.testimonials to authenticated;

drop policy if exists "Public can read testimonials" on public.testimonials;
create policy "Public can read testimonials"
  on public.testimonials for select to anon, authenticated
  using (true);

drop policy if exists "Authenticated can manage testimonials" on public.testimonials;
create policy "Authenticated can manage testimonials"
  on public.testimonials for all to authenticated
  using (true) with check (true);

-- 3. FAQs (publicly readable)
create table if not exists public.faqs (
  id bigint primary key generated always as identity,
  q text not null,
  a text not null
);

alter table public.faqs enable row level security;
grant select on public.faqs to anon, authenticated;
grant insert, update, delete on public.faqs to authenticated;

drop policy if exists "Public can read faqs" on public.faqs;
create policy "Public can read faqs"
  on public.faqs for select to anon, authenticated
  using (true);

drop policy if exists "Authenticated can manage faqs" on public.faqs;
create policy "Authenticated can manage faqs"
  on public.faqs for all to authenticated
  using (true) with check (true);

-- 4. Inquiries (public can submit INSERT only; authenticated admins manage all)
create table if not exists public.inquiries (
  id bigint primary key generated always as identity,
  client_name text not null,
  email text not null,
  phone text not null,
  project_type text not null,
  budget text not null,
  description text default '',
  status text default 'Lead',
  notes text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.inquiries enable row level security;
grant insert on public.inquiries to anon;
grant select, insert, update, delete on public.inquiries to authenticated;

drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries"
  on public.inquiries for insert to anon, authenticated
  with check (true);

drop policy if exists "Authenticated can manage inquiries" on public.inquiries;
create policy "Authenticated can manage inquiries"
  on public.inquiries for all to authenticated
  using (true) with check (true);

-- 5. Enable Realtime (Postgres Changes) on inquiries
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'inquiries'
  ) then
    alter publication supabase_realtime add table public.inquiries;
  end if;
end $$;

-- 6. Private Storage bucket for project/admin uploads
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', false)
on conflict (id) do nothing;

drop policy if exists "Authenticated can manage uploads bucket" on storage.objects;
create policy "Authenticated can manage uploads bucket"
  on storage.objects for all to authenticated
  using (bucket_id = 'uploads')
  with check (bucket_id = 'uploads');

-- 7. Seed initial showcase data (only if tables are empty)
insert into public.projects (title, type, loc, area, year, img)
select * from (values
  ('Grand Living Room', 'Residential', 'Jubilee Hills', '4,500 sqft', 2025, 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=800&auto=format&fit=crop'),
  ('Modern Corporate Office', 'Office', 'Gachibowli', '12,000 sqft', 2025, 'https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=800&auto=format&fit=crop'),
  ('Luxury Penthouse', 'Luxury Apartment', 'Banjara Hills', '3,800 sqft', 2026, 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=800&auto=format&fit=crop'),
  ('Bespoke Royal Villa', 'Villa', 'Financial District', '7,500 sqft', 2024, 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=800&auto=format&fit=crop'),
  ('Golden Boutique Lounge', 'Retail', 'Begumpet', '2,200 sqft', 2025, 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?q=80&w=800&auto=format&fit=crop'),
  ('Minimalist Dining Suite', 'Hospitality', 'Madhapur', '1,800 sqft', 2026, 'https://images.unsplash.com/photo-1615873968403-89e068629265?q=80&w=800&auto=format&fit=crop')
) as v(title, type, loc, area, year, img)
where not exists (select 1 from public.projects);

insert into public.testimonials (name, loc, role, review, rating, img)
select * from (values
  ('Phanindra Reddy', 'Jubilee Hills', 'Villa Owner', 'The turnkey execution by PROMACON was seamless. They turned our raw structure into a breathtaking, luxurious villa. Their custom furniture design is world-class.', 5, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop'),
  ('Ananya Rao', 'Banjara Hills', 'Penthouse Owner', 'We are impressed with their transparent pricing and timely delivery. The modular kitchen and smart lighting layouts created by the team make our home look magical.', 5, 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=150&auto=format&fit=crop'),
  ('Kiran Kumar', 'Gachibowli', 'Corporate Manager', 'Our office interior design perfectly reflects our corporate brand identity. Excellent space planning, modern ergonomics, and zero timeline delays.', 5, 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=150&auto=format&fit=crop')
) as v(name, loc, role, review, rating, img)
where not exists (select 1 from public.testimonials);

insert into public.faqs (q, a)
select * from (values
  ('What services do you offer?', 'We provide comprehensive interior design, architectural planning, space planning, turnkey execution, false ceilings, custom wardrobes, modular kitchens, luxury 3D rendering, and lighting designs.'),
  ('What is your main design style?', 'Our signature style is Modern Minimal Luxury. We create clean, sophisticated, functional, and timeless spaces tailored to each client''s tastes.'),
  ('How long does a typical interior design project take?', 'A standard residential project takes 45 to 60 days, whereas larger villas and commercial complexes take between 90 to 120 days depending on complexity.'),
  ('Do you charge for the initial consultation?', 'No, our initial design and site assessment consultation is completely free.'),
  ('What is the difference between turnkey solutions and design-only services?', 'Design-only provides blueprints and 3D mockups. Turnkey solutions include design, material procurement, on-site labor management, execution, quality control, and the final keys handover.'),
  ('Do you offer a warranty on your materials?', 'Yes, we provide up to a 10-year warranty on modular kitchens, wardrobe fittings, and selected premium materials.'),
  ('How do you estimate the budget of a project?', 'Budget estimation depends on square footage, design requirements, and material selection. We offer completely transparent, line-item pricing so you know exactly where every rupee goes.'),
  ('Can we make changes to the design after work begins?', 'Minor modifications are accommodated. Major revisions after material procurement are discussed alongside budget adjustments before execution.'),
  ('Can you incorporate existing furniture into new designs?', 'Absolutely! We love blending classic, sentimental pieces of furniture into our modern interior layouts.'),
  ('Do you handle local municipal building approvals?', 'Yes, our team of legal engineers handles planning approvals and paperwork for contracting and construction.'),
  ('How do you ensure quality control during construction?', 'We have dedicated site engineers and quality check managers performing multi-stage inspections at every stage of execution.'),
  ('What areas do you serve?', 'We primarily execute luxury interior projects across Hyderabad and neighboring regions.'),
  ('Do you provide 3D visualizations before execution?', 'Yes, we provide photo-realistic 3D visualizations and walkthroughs so you can inspect your space before a single brick is laid.'),
  ('Who will be my point of contact during the project?', 'A dedicated Project Manager will be assigned to you. They will send you daily progress reports and coordinate all design updates.'),
  ('How do we make payments?', 'Payments are broken down into logical milestones (e.g. Booking, 3D Approval, Material Delivery, Mid-Execution, Handover).'),
  ('What premium materials do you use?', 'We partner with top global brands for plywood, fittings, paints, veneer, marble, and custom hardware to ensure durability and high-end finishes.'),
  ('Do you execute commercial and office interiors?', 'Yes, we have extensive experience executing corporate offices, tech parks, retail outlets, and luxury gold showrooms.'),
  ('Do you offer after-sales support?', 'Yes, we offer dedicated after-sales support with a 48-hour response time for any repair or alignment checks.'),
  ('What happens during a site visit?', 'During the site visit, our architect measures dimensions, checks structural pillars, inspects sunlight angles, and assesses water/electrical inlets.'),
  ('How can I book a consultation?', 'You can book a consultation by filling out our online form, sending a message on WhatsApp, or calling us directly.'),
  ('What makes PROMACON unique?', 'Our combination of high-end design, transparent pricing, dedicated management, on-time delivery, and 10+ years of contracting expertise.')
) as v(q, a)
where not exists (select 1 from public.faqs);
