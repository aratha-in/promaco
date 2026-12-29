-- Blog / Articles table for Promaco CMS

create table if not exists public.posts (
  id bigint primary key generated always as identity,
  slug text unique not null,
  tag text not null default 'Interior Trends',
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  img text not null,
  author text not null default 'PROMACON Design Team',
  published boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.posts enable row level security;
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;

drop policy if exists "Public can read published posts" on public.posts;
create policy "Public can read published posts"
  on public.posts for select to anon
  using (published = true);

drop policy if exists "Authenticated can manage posts" on public.posts;
create policy "Authenticated can manage posts"
  on public.posts for all to authenticated
  using (true) with check (true);

insert into public.posts (slug, tag, title, excerpt, content, img, author, published)
select * from (values
  (
    'modern-minimalist-luxury-2026',
    'Interior Trends',
    'Modern Minimalist Luxury: Less is More in 2026',
    'Discover how clean architectural lines, tactile natural materials, and warm ambient lighting are defining contemporary luxury residences in 2026.',
    E'Modern minimalist luxury is no longer about cold white rooms or empty spaces. In 2026, discerning homeowners are embracing warmth, restraint, and craftsmanship—where every surface, joint, and shadow feels intentional.\n\nStart with a disciplined material palette. Pair honed travertine or matte limestone with fluted oak veneers, limewash plaster walls, and brushed brass hardware. When you limit the number of materials in a room, the natural grain and texture of each element become the hero.\n\nLighting transforms minimalism into luxury. Layer recessed architectural downlights with concealed warm cove LED strips (2700K–3000K) and a single sculptural pendant or chandelier to anchor the room.\n\nFinally, prioritize concealed storage. Full-height handleless cabinetry, integrated appliance garages, and flush wardrobe doors keep daily clutter completely out of sight so your space feels calm and timeless every single day.',
    'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=1200&auto=format&fit=crop',
    'PROMACON Design Team',
    true
  ),
  (
    'olive-green-gold-accents-mood',
    'Color Psychology',
    'How Deep Olive Green & Gold Accents Influence Mood',
    'Explore why pairing earthy olive greens with brushed gold hardware creates grounded, welcoming interiors that feel both calm and elevated.',
    E'Color shapes how we feel the moment we walk into a room. Deep olive green sits at the intersection of nature and sophistication—it lowers visual stress, fosters calm focus, and ages gracefully compared to short-lived trend colors.\n\nBecause olive carries warm yellow undertones, it pairs effortlessly with brushed gold and antique brass accents. Gold introduces subtle luminosity and reflects warm ambient light without feeling flashy or overwhelming.\n\nFor balanced execution, reserve deep olive for anchoring features such as kitchen base cabinetry, a study accent wall, or velvet dining chairs. Balance it with generous warm whites (#F8F8F6), natural walnut wood, and tactile linen drapery.\n\nRepeat the gold note thoughtfully across cabinet pulls, mirror trims, and slender pendant fixtures to tie the entire home together in one cohesive visual signature.',
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?q=80&w=1200&auto=format&fit=crop',
    'PROMACON Design Team',
    true
  ),
  (
    'smart-multi-functional-wardrobes-desks',
    'Space Saving',
    'Smart Multi-Functional Wardrobes & Hideaway Desks',
    'Practical modular storage ideas for urban apartments—from floor-to-ceiling wardrobes with bronze fluted glass to pull-out study nooks.',
    E'Modern urban apartments demand spaces that work twice as hard without looking crowded. Smart modular joinery turns every vertical inch and awkward alcove into purposeful storage.\n\nStart by designing wardrobes floor-to-ceiling. The top loft zone neatly hides luggage and seasonal bedding, while eye-level compartments hold everyday attire with soft-close pull-out trouser racks, velvet jewelry trays, and motion-sensor LED strips.\n\nIntegrating a hideaway study desk inside a wardrobe bay is ideal for hybrid work. Pocket doors fold back completely during the workday and close flush in seconds once the evening begins.\n\nSliding doors with tinted fluted glass keep bedrooms visually light while softly obscuring contents—giving you boutique-hotel polish alongside effortless everyday practicality.',
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=1200&auto=format&fit=crop',
    'PROMACON Design Team',
    true
  )
) as v(slug, tag, title, excerpt, content, img, author, published)
where not exists (select 1 from public.posts);
