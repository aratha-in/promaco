import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import styles from "../../../styles/Home.module.css";

const FALLBACK_POSTS = [
  {
    slug: "modern-minimalist-luxury-2026",
    tag: "Interior Trends",
    title: "Modern Minimalist Luxury: Less is More in 2026",
    excerpt: "Discover how clean architectural lines, tactile natural materials, and warm ambient lighting are defining contemporary luxury residences in 2026.",
    content:
      "Modern minimalist luxury is no longer about cold white rooms or empty spaces. In 2026, discerning homeowners are embracing warmth, restraint, and craftsmanship—where every surface, joint, and shadow feels intentional.\n\nStart with a disciplined material palette. Pair honed travertine or matte limestone with fluted oak veneers, limewash plaster walls, and brushed brass hardware. When you limit the number of materials in a room, the natural grain and texture of each element become the hero.\n\nLighting transforms minimalism into luxury. Layer recessed architectural downlights with concealed warm cove LED strips (2700K–3000K) and a single sculptural pendant or chandelier to anchor the room.\n\nFinally, prioritize concealed storage. Full-height handleless cabinetry, integrated appliance garages, and flush wardrobe doors keep daily clutter completely out of sight so your space feels calm and timeless every single day.",
    img: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=1200&auto=format&fit=crop",
    author: "PROMACON Design Team",
    created_at: "2026-01-10T00:00:00Z",
  },
  {
    slug: "olive-green-gold-accents-mood",
    tag: "Color Psychology",
    title: "How Deep Olive Green & Gold Accents Influence Mood",
    excerpt: "Explore why pairing earthy olive greens with brushed gold hardware creates grounded, welcoming interiors that feel both calm and elevated.",
    content:
      "Color shapes how we feel the moment we walk into a room. Deep olive green sits at the intersection of nature and sophistication—it lowers visual stress, fosters calm focus, and ages gracefully compared to short-lived trend colors.\n\nBecause olive carries warm yellow undertones, it pairs effortlessly with brushed gold and antique brass accents. Gold introduces subtle luminosity and reflects warm ambient light without feeling flashy or overwhelming.\n\nFor balanced execution, reserve deep olive for anchoring features such as kitchen base cabinetry, a study accent wall, or velvet dining chairs. Balance it with generous warm whites (#F8F8F6), natural walnut wood, and tactile linen drapery.\n\nRepeat the gold note thoughtfully across cabinet pulls, mirror trims, and slender pendant fixtures to tie the entire home together in one cohesive visual signature.",
    img: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?q=80&w=1200&auto=format&fit=crop",
    author: "PROMACON Design Team",
    created_at: "2026-02-05T00:00:00Z",
  },
  {
    slug: "smart-multi-functional-wardrobes-desks",
    tag: "Space Saving",
    title: "Smart Multi-Functional Wardrobes & Hideaway Desks",
    excerpt: "Practical modular storage ideas for urban apartments—from floor-to-ceiling wardrobes with bronze fluted glass to pull-out study nooks.",
    content:
      "Modern urban apartments demand spaces that work twice as hard without looking crowded. Smart modular joinery turns every vertical inch and awkward alcove into purposeful storage.\n\nStart by designing wardrobes floor-to-ceiling. The top loft zone neatly hides luggage and seasonal bedding, while eye-level compartments hold everyday attire with soft-close pull-out trouser racks, velvet jewelry trays, and motion-sensor LED strips.\n\nIntegrating a hideaway study desk inside a wardrobe bay is ideal for hybrid work. Pocket doors fold back completely during the workday and close flush in seconds once the evening begins.\n\nSliding doors with tinted fluted glass keep bedrooms visually light while softly obscuring contents—giving you boutique-hotel polish alongside effortless everyday practicality.",
    img: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=1200&auto=format&fit=crop",
    author: "PROMACON Design Team",
    created_at: "2026-02-20T00:00:00Z",
  },
];

export async function generateMetadata({ params }) {
  const { slug } = await params;
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("posts")
      .select("title, excerpt")
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();
    if (data) {
      return {
        title: `${data.title} | PROMACON Blog`,
        description: data.excerpt || data.title,
      };
    }
  } catch {
    // ignore metadata errors before migration
  }
  const fallback = FALLBACK_POSTS.find((p) => p.slug === slug);
  return {
    title: fallback ? `${fallback.title} | PROMACON Blog` : "Article | PROMACON Blog",
    description: fallback?.excerpt || "Interior design insights from PROMACON Buildtech LLP.",
  };
}

export default async function BlogArticlePage({ params }) {
  const { slug } = await params;
  let post = null;

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();
    post = data;
  } catch {
    post = null;
  }

  if (!post) {
    post = FALLBACK_POSTS.find((p) => p.slug === slug) || null;
  }

  if (!post) {
    notFound();
  }

  const paragraphs = String(post.content || post.excerpt || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const formattedDate = post.created_at
    ? new Date(post.created_at).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--warm-white)" }}>
      <header className={styles.header} style={{ position: "sticky" }}>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Link href="/" className={styles.logo} aria-label="PROMACON Home">
            <Image src="/promacon-buildtech-llp-logo.png" alt="PROMACON" width={1792} height={399} className={styles.logoImg} unoptimized />
          </Link>
          <Link href="/#blog" className={styles.navLink}>
            &larr; Back to Home
          </Link>
        </div>
      </header>

      <main className="container" style={{ maxWidth: "860px", paddingTop: "4rem", paddingBottom: "6rem" }}>
        <span className={styles.tag}>{post.tag}</span>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(2rem, 4vw, 3rem)", fontWeight: 400, color: "var(--charcoal)", lineHeight: 1.2, marginBottom: "1rem" }}>
          {post.title}
        </h1>
        <p style={{ fontSize: "0.9rem", color: "#666", marginBottom: "2rem" }}>
          By <strong>{post.author || "PROMACON Design Team"}</strong>
          {formattedDate ? ` • ${formattedDate}` : ""}
        </p>

        {post.img && (
          <div style={{ width: "100%", aspectRatio: "16 / 9", borderRadius: "8px", overflow: "hidden", marginBottom: "2.5rem", backgroundColor: "var(--warm-white-dark)" }}>
            <img
              src={post.img}
              alt={post.title}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          </div>
        )}

        {post.excerpt && (
          <p style={{ fontSize: "1.15rem", color: "#333", lineHeight: 1.7, marginBottom: "2rem", borderLeft: "3px solid var(--gold)", paddingLeft: "1.25rem", fontStyle: "italic" }}>
            {post.excerpt}
          </p>
        )}

        <article style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {paragraphs.map((para, idx) => (
            <p key={idx} style={{ fontSize: "1.02rem", color: "#444", lineHeight: 1.85 }}>
              {para}
            </p>
          ))}
        </article>

        <div style={{ marginTop: "4rem", padding: "2.5rem", backgroundColor: "var(--charcoal)", color: "var(--white)", borderRadius: "8px", textAlign: "center" }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.75rem", fontWeight: 400, marginBottom: "0.75rem" }}>
            Ready to Transform Your Space?
          </h3>
          <p style={{ color: "#ccc", marginBottom: "1.5rem" }}>
            Speak with our design leads for a bespoke layout plan and transparent estimate.
          </p>
          <Link href="/#contact" className={styles.btnPrimary}>
            Get Free Consultation
          </Link>
        </div>
      </main>
    </div>
  );
}
