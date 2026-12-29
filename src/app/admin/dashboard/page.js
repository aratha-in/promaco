"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import styles from "../../../styles/Admin.module.css";
import homeStyles from "../../../styles/Home.module.css";
import { subscribeToInquiries } from "@/lib/supabase/realtime";

const PROJECT_TYPES = [
  "Residential Construction",
  "Luxury Home Interior",
  "Commercial Office Space",
  "Retail / Gold Showroom",
  "Factory / Industrial",
  "Healthcare / Educational",
  "Renovation & Fit-out",
];

const BUDGET_RANGES = [
  "Under ₹10 Lakhs",
  "₹10 Lakhs - ₹25 Lakhs",
  "₹25 Lakhs - ₹50 Lakhs",
  "₹50 Lakhs - ₹1 Crore",
  "Above ₹1 Crore",
];

const PORTFOLIO_CATEGORIES = [
  "Residential",
  "Office",
  "Luxury Apartment",
  "Villa",
  "Retail",
  "Hospitality",
];

const EMPTY_CLIENT = {
  client_name: "",
  email: "",
  phone: "",
  project_type: "",
  budget: "",
  description: "",
};

const EMPTY_PROJECT = {
  title: "",
  type: "Residential",
  loc: "",
  area: "",
  year: new Date().getFullYear(),
  img: "",
};

const EMPTY_TESTIMONIAL = {
  name: "",
  loc: "",
  role: "",
  rating: 5,
  review: "",
  img: "",
};

const EMPTY_FAQ = {
  q: "",
  a: "",
};

const EMPTY_POST = {
  title: "",
  slug: "",
  tag: "Interior Trends",
  author: "PROMACON Design Team",
  excerpt: "",
  content: "",
  img: "",
  published: true,
};

const BLOG_TAGS = [
  "Interior Trends",
  "Color Psychology",
  "Space Saving",
  "Modular Kitchens",
  "Architecture",
  "Lighting Design",
  "Turnkey Guide",
];

export default function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState("");
  const [activeTab, setActiveTab] = useState("inquiries");
  const [notice, setNotice] = useState({ type: "", text: "" });

  // Data collections
  const [inquiries, setInquiries] = useState([]);
  const [projects, setProjects] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [posts, setPosts] = useState([]);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [mediaFolder, setMediaFolder] = useState("projects");
  const [mediaUrls, setMediaUrls] = useState({});
  const [uploading, setUploading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  // Inquiry filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modals
  const [activeInquiry, setActiveInquiry] = useState(null);
  const [showAddInquiry, setShowAddInquiry] = useState(false);
  const [newClientData, setNewClientData] = useState(EMPTY_CLIENT);

  const [projectModal, setProjectModal] = useState(null); // { mode: 'add'|'edit', data }
  const [testimonialModal, setTestimonialModal] = useState(null);
  const [faqModal, setFaqModal] = useState(null);
  const [postModal, setPostModal] = useState(null);

  const router = useRouter();

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((curr) => (curr.text === text ? { type: "", text: "" } : curr));
    }, 4000);
  }, []);

  const fetchInquiries = useCallback(async () => {
    try {
      const res = await fetch("/api/inquiries");
      if (res.ok) setInquiries(await res.json());
    } catch (err) {
      console.error("Failed to load inquiries:", err);
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/projects");
      if (res.ok) setProjects(await res.json());
    } catch (err) {
      console.error("Failed to load projects:", err);
    }
  }, []);

  const fetchTestimonials = useCallback(async () => {
    try {
      const res = await fetch("/api/testimonials");
      if (res.ok) setTestimonials(await res.json());
    } catch (err) {
      console.error("Failed to load testimonials:", err);
    }
  }, []);

  const fetchFaqs = useCallback(async () => {
    try {
      const res = await fetch("/api/faqs");
      if (res.ok) setFaqs(await res.json());
    } catch (err) {
      console.error("Failed to load FAQs:", err);
    }
  }, []);

  const fetchPosts = useCallback(async () => {
    try {
      const res = await fetch("/api/posts?all=1");
      if (res.ok) setPosts(await res.json());
    } catch (err) {
      console.error("Failed to load blog posts:", err);
    }
  }, []);

  const fetchMedia = useCallback(async (folder = "projects") => {
    try {
      const res = await fetch(`/api/storage?folder=${encodeURIComponent(folder)}`);
      if (!res.ok) return;
      const data = await res.json();
      const files = (data.files || []).filter((f) => f.name && !f.name.endsWith(".emptyFolderPlaceholder"));
      setMediaFiles(files);

      // Fetch signed preview URLs for images
      const urlMap = {};
      await Promise.all(
        files.map(async (f) => {
          const fullPath = folder ? `${folder}/${f.name}` : f.name;
          try {
            const sr = await fetch(`/api/storage?path=${encodeURIComponent(fullPath)}`);
            if (sr.ok) {
              const sd = await sr.json();
              urlMap[fullPath] = sd.url;
            }
          } catch {
            // ignore individual preview failures
          }
        })
      );
      setMediaUrls(urlMap);
    } catch (err) {
      console.error("Failed to load media:", err);
    }
  }, []);

  // Auth check & initial load
  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/auth/check");
        if (!res.ok) throw new Error("Not authenticated");
        const data = await res.json();
        setUsername(data.username || "Admin");
        setAuthenticated(true);
        setLoadingData(true);
        await Promise.all([
          fetchInquiries(),
          fetchProjects(),
          fetchTestimonials(),
          fetchFaqs(),
          fetchPosts(),
          fetchMedia("projects"),
        ]);
      } catch {
        router.push("/admin/login");
      } finally {
        setCheckingAuth(false);
        setLoadingData(false);
      }
    }
    init();
  }, [router, fetchInquiries, fetchProjects, fetchTestimonials, fetchFaqs, fetchPosts, fetchMedia]);

  // Live Realtime updates for inquiries
  useEffect(() => {
    if (!authenticated) return;
    return subscribeToInquiries(() => {
      fetchInquiries();
    });
  }, [authenticated, fetchInquiries]);

  // Reload media when folder changes
  useEffect(() => {
    if (!authenticated) return;
    fetchMedia(mediaFolder);
  }, [authenticated, mediaFolder, fetchMedia]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  // Upload helper for modals & media library
  const uploadFileToStorage = async (file, folder) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/storage", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      flash("success", `Uploaded ${file.name} to Storage.`);
      await fetchMedia(mediaFolder);
      return data;
    } catch (err) {
      flash("error", err.message || "Upload failed.");
      return null;
    } finally {
      setUploading(false);
    }
  };

  // --- INQUIRIES HANDLERS ---
  const handleUpdateInquiry = async (e) => {
    e.preventDefault();
    if (!activeInquiry) return;
    try {
      const res = await fetch(`/api/inquiries/${activeInquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(activeInquiry),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to update inquiry.");
      }
      setInquiries((prev) => prev.map((i) => (i.id === activeInquiry.id ? activeInquiry : i)));
      setActiveInquiry(null);
      flash("success", "Inquiry updated.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  const handleDeleteInquiry = async (id) => {
    if (!confirm("Permanently delete this client inquiry?")) return;
    try {
      const res = await fetch(`/api/inquiries/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete inquiry.");
      setInquiries((prev) => prev.filter((i) => i.id !== id));
      flash("success", "Inquiry deleted.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  const handleAddClient = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newClientData),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to add client.");
      setShowAddInquiry(false);
      setNewClientData(EMPTY_CLIENT);
      await fetchInquiries();
      flash("success", "New client lead added.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  // --- PROJECTS HANDLERS ---
  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!projectModal) return;
    const isEdit = projectModal.mode === "edit";
    const url = isEdit ? `/api/projects/${projectModal.data.id}` : "/api/projects";
    const method = isEdit ? "PATCH" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(projectModal.data),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to save project.");
      await fetchProjects();
      setProjectModal(null);
      flash("success", isEdit ? "Project updated." : "Project added.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!confirm("Delete this project from the website portfolio?")) return;
    try {
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete project.");
      setProjects((prev) => prev.filter((p) => p.id !== id));
      flash("success", "Project deleted.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  // --- TESTIMONIALS HANDLERS ---
  const handleSaveTestimonial = async (e) => {
    e.preventDefault();
    if (!testimonialModal) return;
    const isEdit = testimonialModal.mode === "edit";
    const url = isEdit ? `/api/testimonials/${testimonialModal.data.id}` : "/api/testimonials";
    const method = isEdit ? "PATCH" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testimonialModal.data),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to save testimonial.");
      await fetchTestimonials();
      setTestimonialModal(null);
      flash("success", isEdit ? "Testimonial updated." : "Testimonial added.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  const handleDeleteTestimonial = async (id) => {
    if (!confirm("Delete this testimonial?")) return;
    try {
      const res = await fetch(`/api/testimonials/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete testimonial.");
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
      flash("success", "Testimonial deleted.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  // --- FAQS HANDLERS ---
  const handleSaveFaq = async (e) => {
    e.preventDefault();
    if (!faqModal) return;
    const isEdit = faqModal.mode === "edit";
    const url = isEdit ? `/api/faqs/${faqModal.data.id}` : "/api/faqs";
    const method = isEdit ? "PATCH" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(faqModal.data),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to save FAQ.");
      await fetchFaqs();
      setFaqModal(null);
      flash("success", isEdit ? "FAQ updated." : "FAQ added.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  const handleDeleteFaq = async (id) => {
    if (!confirm("Delete this FAQ?")) return;
    try {
      const res = await fetch(`/api/faqs/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete FAQ.");
      setFaqs((prev) => prev.filter((f) => f.id !== id));
      flash("success", "FAQ deleted.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  // --- BLOG POSTS HANDLERS ---
  const handleSavePost = async (e) => {
    e.preventDefault();
    if (!postModal) return;
    const isEdit = postModal.mode === "edit";
    const url = isEdit ? `/api/posts/${postModal.data.id}` : "/api/posts";
    const method = isEdit ? "PATCH" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(postModal.data),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to save article.");
      await fetchPosts();
      setPostModal(null);
      flash("success", isEdit ? "Article updated." : "Article published.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  const handleDeletePost = async (id) => {
    if (!confirm("Delete this blog article?")) return;
    try {
      const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete article.");
      setPosts((prev) => prev.filter((p) => p.id !== id));
      flash("success", "Article deleted.");
    } catch (err) {
      flash("error", err.message);
    }
  };

  // --- MEDIA HANDLERS ---
  const handleDeleteMedia = async (fullPath) => {
    if (!confirm(`Delete "${fullPath}" from Supabase Storage?`)) return;
    try {
      const res = await fetch(`/api/storage?path=${encodeURIComponent(fullPath)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete file.");
      flash("success", "File deleted from Storage.");
      await fetchMedia(mediaFolder);
    } catch (err) {
      flash("error", err.message);
    }
  };

  const handleCopyUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      flash("success", "Signed URL copied to clipboard.");
    } catch {
      flash("error", "Could not copy URL.");
    }
  };

  // Inquiry filtering & CSV export
  const filteredInquiries = inquiries.filter((item) => {
    const q = search.toLowerCase();
    const matchesSearch =
      (item.client_name || "").toLowerCase().includes(q) ||
      (item.email || "").toLowerCase().includes(q) ||
      (item.phone || "").includes(search);
    const matchesType = typeFilter === "all" || item.project_type === typeFilter;
    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const handleExportCSV = () => {
    const headers = [
      "ID", "Client Name", "Email", "Phone", "Project Type",
      "Budget", "Project Description", "Status", "Follow-up Notes", "Date Added",
    ];
    const rows = filteredInquiries.map((item) => [
      item.id, item.client_name, item.email, item.phone, item.project_type,
      item.budget, item.description || "", item.status, item.notes || "",
      new Date(item.created_at).toLocaleDateString(),
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(","), ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `PROMACON_Client_Database_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const stats = {
    total: inquiries.length,
    leads: inquiries.filter((i) => i.status === "Lead").length,
    design: inquiries.filter((i) => i.status === "In Design").length,
    construction: inquiries.filter((i) => i.status === "Execution").length,
    completed: inquiries.filter((i) => i.status === "Completed").length,
  };

  const navItems = [
    { key: "inquiries", label: "Inquiries (CRM)", count: inquiries.length },
    { key: "projects", label: "Projects", count: projects.length },
    { key: "testimonials", label: "Testimonials", count: testimonials.length },
    { key: "posts", label: "Blog / Articles", count: posts.length },
    { key: "faqs", label: "FAQs", count: faqs.length },
    { key: "media", label: "Media Library", count: mediaFiles.length },
  ];

  const headerMeta = {
    inquiries: { title: "Client Inquiries", sub: "PROMACON CRM • Live updates via Supabase Realtime" },
    projects: { title: "Projects Portfolio", sub: "Manage projects shown on the public website" },
    testimonials: { title: "Client Testimonials", sub: "Manage customer reviews and star ratings" },
    posts: { title: "Blog & Articles", sub: "Write and publish design articles shown on the homepage & /blog/[slug]" },
    faqs: { title: "FAQs Manager", sub: "Manage frequently asked questions shown on the website" },
    media: { title: "Media Library", sub: "Supabase Storage • Private `uploads` bucket (signed URLs expire in 1 hour)" },
  }[activeTab];

  if (checkingAuth) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "var(--ivory)", fontFamily: "var(--font-display)" }}>
        <p style={{ fontSize: "1.2rem", color: "var(--gold-dark)" }}>Verifying CMS credentials...</p>
      </div>
    );
  }

  if (!authenticated) return null;

  return (
    <div className={styles.layout}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.brandLogoWrap}>
            <Image src="/promacon-buildtech-llp-logo.png" alt="PROMACON" width={1792} height={399} className={styles.brandLogoImg} unoptimized />
          </div>
          <span style={{ wordBreak: "break-all" }}>{username}</span>
        </div>

        <ul className={styles.menu}>
          {navItems.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`${styles.menuItemBtn} ${activeTab === item.key ? styles.menuItemBtnActive : ""}`}
              >
                <span>{item.label}</span>
                <span className={styles.menuCount}>{item.count}</span>
              </button>
            </li>
          ))}
        </ul>

        <Link href="/" target="_blank" className={styles.sidebarFooterLink}>
          View Live Website &nearr;
        </Link>
        <button onClick={handleLogout} className={`${styles.logoutBtn} ${styles.logoutBtnNoAuto}`}>
          Log Out
        </button>
      </aside>

      {/* Main CMS Workspace */}
      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <h1>
              {headerMeta.title}
              {activeTab === "inquiries" && (
                <span className={styles.livePill}>
                  <span className={styles.liveDot}></span> Live
                </span>
              )}
            </h1>
            <p className={styles.dateDisplay}>{headerMeta.sub}</p>
          </div>
          <div className={styles.headerActions}>
            {activeTab === "inquiries" && (
              <button onClick={() => setShowAddInquiry(true)} className={homeStyles.btnPrimary} style={{ padding: "0.75rem 1.5rem" }}>
                + Add Inquiry
              </button>
            )}
            {activeTab === "projects" && (
              <button onClick={() => setProjectModal({ mode: "add", data: { ...EMPTY_PROJECT } })} className={homeStyles.btnPrimary} style={{ padding: "0.75rem 1.5rem" }}>
                + Add Project
              </button>
            )}
            {activeTab === "testimonials" && (
              <button onClick={() => setTestimonialModal({ mode: "add", data: { ...EMPTY_TESTIMONIAL } })} className={homeStyles.btnPrimary} style={{ padding: "0.75rem 1.5rem" }}>
                + Add Testimonial
              </button>
            )}
            {activeTab === "posts" && (
              <button onClick={() => setPostModal({ mode: "add", data: { ...EMPTY_POST } })} className={homeStyles.btnPrimary} style={{ padding: "0.75rem 1.5rem" }}>
                + Write Article
              </button>
            )}
            {activeTab === "faqs" && (
              <button onClick={() => setFaqModal({ mode: "add", data: { ...EMPTY_FAQ } })} className={homeStyles.btnPrimary} style={{ padding: "0.75rem 1.5rem" }}>
                + Add FAQ
              </button>
            )}
            {activeTab === "media" && (
              <label className={homeStyles.btnPrimary} style={{ padding: "0.75rem 1.5rem", cursor: uploading ? "wait" : "pointer" }}>
                {uploading ? "Uploading..." : "+ Upload File"}
                <input
                  type="file"
                  style={{ display: "none" }}
                  disabled={uploading}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) await uploadFileToStorage(file, mediaFolder);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
        </header>

        {notice.text && (
          <div className={`${styles.cmsNotice} ${notice.type === "error" ? styles.cmsNoticeError : styles.cmsNoticeSuccess}`}>
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice({ type: "", text: "" })} className={styles.modalClose} style={{ fontSize: "1.1rem" }}>
              &times;
            </button>
          </div>
        )}

        {/* Overview KPI Row */}
        <section className={styles.statsGrid}>
          {activeTab === "inquiries" ? (
            <>
              <div className={`${styles.statCard} ${styles.statCardGold}`}>
                <span className={styles.statTitle}>Total Inquiries</span>
                <span className={styles.statValue}>{stats.total}</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statTitle}>Open Leads</span>
                <span className={styles.statValue}>{stats.leads}</span>
              </div>
              <div className={`${styles.statCard} ${styles.statCardBlue}`}>
                <span className={styles.statTitle}>In Design</span>
                <span className={styles.statValue}>{stats.design}</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statTitle}>Execution</span>
                <span className={styles.statValue}>{stats.construction}</span>
              </div>
              <div className={`${styles.statCard} ${styles.statCardGreen}`}>
                <span className={styles.statTitle}>Completed</span>
                <span className={styles.statValue}>{stats.completed}</span>
              </div>
            </>
          ) : (
            <>
              <div className={`${styles.statCard} ${styles.statCardGold}`}>
                <span className={styles.statTitle}>Inquiries</span>
                <span className={styles.statValue}>{inquiries.length}</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statTitle}>Projects</span>
                <span className={styles.statValue}>{projects.length}</span>
              </div>
              <div className={`${styles.statCard} ${styles.statCardBlue}`}>
                <span className={styles.statTitle}>Testimonials</span>
                <span className={styles.statValue}>{testimonials.length}</span>
              </div>
              <div className={`${styles.statCard} ${styles.statCardGreen}`}>
                <span className={styles.statTitle}>Blog Posts</span>
                <span className={styles.statValue}>{posts.length}</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statTitle}>FAQs</span>
                <span className={styles.statValue}>{faqs.length}</span>
              </div>
            </>
          )}
        </section>

        {/* --- TAB 1: INQUIRIES --- */}
        {activeTab === "inquiries" && (
          <section className={styles.tableCard}>
            <div className={styles.filters}>
              <input
                type="text"
                placeholder="Search clients by name, email, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={styles.filterInput}
              />
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={styles.filterInput}>
                <option value="all">All Project Types</option>
                {PROJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={styles.filterInput}>
                <option value="all">All Stages</option>
                <option value="Lead">Lead</option>
                <option value="In Design">In Design</option>
                <option value="Execution">Execution</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              <button onClick={handleExportCSV} className={styles.csvBtn}>Export to CSV</button>
            </div>

            <div className={styles.tableWrapper}>
              {loadingData ? (
                <div style={{ padding: "3rem", textAlign: "center", color: "#888" }}>Loading inquiries...</div>
              ) : filteredInquiries.length === 0 ? (
                <div className={styles.emptyState}><p>No inquiries found.</p></div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Client / Contact</th>
                      <th>Project Category</th>
                      <th>Est. Budget</th>
                      <th>Stage</th>
                      <th>Notes</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInquiries.map((item) => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>
                        <td>
                          <strong style={{ display: "block", color: "var(--charcoal)" }}>{item.client_name}</strong>
                          <span style={{ display: "block", fontSize: "0.85rem", color: "#666" }}>{item.phone}</span>
                          <span style={{ display: "block", fontSize: "0.85rem", color: "#666" }}>{item.email}</span>
                        </td>
                        <td>{item.project_type}</td>
                        <td>{item.budget}</td>
                        <td>
                          <span
                            className={`${styles.badge} ${
                              item.status === "Lead" ? styles.badgeLead
                                : item.status === "In Design" ? styles.badgeDesign
                                : item.status === "Execution" ? styles.badgeConstruction
                                : item.status === "Completed" ? styles.badgeCompleted
                                : styles.badgeCancelled
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td style={{ maxWidth: "240px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          <span style={{ fontSize: "0.85rem", color: "#666" }}>
                            {item.notes || <em style={{ color: "#aaa" }}>No notes...</em>}
                          </span>
                        </td>
                        <td>
                          <div className={styles.actions}>
                            <button onClick={() => setActiveInquiry(item)} className={`${styles.actionBtn} ${styles.actionBtnEdit}`}>Edit</button>
                            <button onClick={() => handleDeleteInquiry(item.id)} className={`${styles.actionBtn} ${styles.actionBtnDelete}`}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* --- TAB 2: PROJECTS --- */}
        {activeTab === "projects" && (
          <section className={styles.tableCard}>
            <div className={styles.tableWrapper}>
              {projects.length === 0 ? (
                <div className={styles.emptyState}><p>No projects yet. Click &ldquo;+ Add Project&rdquo; to create one.</p></div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Photo</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Location</th>
                      <th>Area</th>
                      <th>Year</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p.id}>
                        <td><img src={p.img} alt={p.title} className={styles.thumbImg} /></td>
                        <td><strong style={{ color: "var(--charcoal)" }}>{p.title}</strong></td>
                        <td>{p.type}</td>
                        <td>{p.loc}</td>
                        <td>{p.area}</td>
                        <td>{p.year}</td>
                        <td>
                          <div className={styles.actions}>
                            <button onClick={() => setProjectModal({ mode: "edit", data: { ...p } })} className={`${styles.actionBtn} ${styles.actionBtnEdit}`}>Edit</button>
                            <button onClick={() => handleDeleteProject(p.id)} className={`${styles.actionBtn} ${styles.actionBtnDelete}`}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* --- TAB 3: TESTIMONIALS --- */}
        {activeTab === "testimonials" && (
          <section className={styles.tableCard}>
            <div className={styles.tableWrapper}>
              {testimonials.length === 0 ? (
                <div className={styles.emptyState}><p>No testimonials yet. Click &ldquo;+ Add Testimonial&rdquo; to create one.</p></div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Photo</th>
                      <th>Client</th>
                      <th>Location</th>
                      <th>Rating</th>
                      <th>Review</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {testimonials.map((t) => (
                      <tr key={t.id}>
                        <td><img src={t.img} alt={t.name} className={styles.avatarImg} /></td>
                        <td>
                          <strong style={{ display: "block", color: "var(--charcoal)" }}>{t.name}</strong>
                          <span style={{ fontSize: "0.82rem", color: "#666" }}>{t.role}</span>
                        </td>
                        <td>{t.loc}</td>
                        <td><span className={styles.stars}>{"★".repeat(t.rating || 5)}{"☆".repeat(5 - (t.rating || 5))}</span></td>
                        <td style={{ maxWidth: "340px", fontSize: "0.88rem", color: "#555" }}>{t.review}</td>
                        <td>
                          <div className={styles.actions}>
                            <button onClick={() => setTestimonialModal({ mode: "edit", data: { ...t } })} className={`${styles.actionBtn} ${styles.actionBtnEdit}`}>Edit</button>
                            <button onClick={() => handleDeleteTestimonial(t.id)} className={`${styles.actionBtn} ${styles.actionBtnDelete}`}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* --- TAB 4: BLOG / ARTICLES --- */}
        {activeTab === "posts" && (
          <section className={styles.tableCard}>
            <div className={styles.tableWrapper}>
              {posts.length === 0 ? (
                <div className={styles.emptyState}><p>No blog articles yet. Click &ldquo;+ Write Article&rdquo; to publish one.</p></div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Cover</th>
                      <th>Title / Slug</th>
                      <th>Category</th>
                      <th>Author</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posts.map((post) => (
                      <tr key={post.id}>
                        <td><img src={post.img} alt={post.title} className={styles.thumbImg} /></td>
                        <td style={{ maxWidth: "300px" }}>
                          <strong style={{ display: "block", color: "var(--charcoal)" }}>{post.title}</strong>
                          <span style={{ fontSize: "0.78rem", color: "#777" }}>/blog/{post.slug}</span>
                        </td>
                        <td>{post.tag}</td>
                        <td>{post.author}</td>
                        <td>
                          <span className={`${styles.badge} ${post.published ? styles.badgeCompleted : styles.badgeLead}`}>
                            {post.published ? "Published" : "Draft"}
                          </span>
                        </td>
                        <td>
                          <div className={styles.actions}>
                            {post.published && (
                              <Link href={`/blog/${post.slug}`} target="_blank" className={`${styles.actionBtn}`} style={{ border: "1px solid var(--ivory-dark)", color: "var(--olive-dark)" }}>
                                View
                              </Link>
                            )}
                            <button onClick={() => setPostModal({ mode: "edit", data: { ...post } })} className={`${styles.actionBtn} ${styles.actionBtnEdit}`}>Edit</button>
                            <button onClick={() => handleDeletePost(post.id)} className={`${styles.actionBtn} ${styles.actionBtnDelete}`}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* --- TAB 5: FAQS --- */}
        {activeTab === "faqs" && (
          <section className={styles.tableCard}>
            <div className={styles.tableWrapper}>
              {faqs.length === 0 ? (
                <div className={styles.emptyState}><p>No FAQs yet. Click &ldquo;+ Add FAQ&rdquo; to create one.</p></div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Question</th>
                      <th>Answer</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {faqs.map((f) => (
                      <tr key={f.id}>
                        <td>#{f.id}</td>
                        <td style={{ maxWidth: "280px" }}><strong style={{ color: "var(--charcoal)" }}>{f.q}</strong></td>
                        <td style={{ maxWidth: "420px", fontSize: "0.88rem", color: "#555" }}>{f.a}</td>
                        <td>
                          <div className={styles.actions}>
                            <button onClick={() => setFaqModal({ mode: "edit", data: { ...f } })} className={`${styles.actionBtn} ${styles.actionBtnEdit}`}>Edit</button>
                            <button onClick={() => handleDeleteFaq(f.id)} className={`${styles.actionBtn} ${styles.actionBtnDelete}`}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* --- TAB 5: MEDIA LIBRARY --- */}
        {activeTab === "media" && (
          <section className={styles.tableCard}>
            <div className={styles.filters} style={{ gridTemplateColumns: "1fr auto" }}>
              <div className={styles.uploadRow}>
                <label style={{ fontSize: "0.85rem", fontWeight: 600, color: "#555" }}>Folder:</label>
                <select value={mediaFolder} onChange={(e) => setMediaFolder(e.target.value)} className={styles.filterInput}>
                  <option value="projects">projects</option>
                  <option value="testimonials">testimonials</option>
                  <option value="documents">documents</option>
                  <option value="quotes">quotes</option>
                </select>
              </div>
              <button onClick={() => fetchMedia(mediaFolder)} className={styles.csvBtn}>Refresh</button>
            </div>

            {mediaFiles.length === 0 ? (
              <div className={styles.emptyState}>
                <p>No files in <strong>uploads/{mediaFolder}</strong> yet. Use &ldquo;+ Upload File&rdquo; above.</p>
              </div>
            ) : (
              <div className={styles.mediaGrid}>
                {mediaFiles.map((file) => {
                  const fullPath = `${mediaFolder}/${file.name}`;
                  const signedUrl = mediaUrls[fullPath];
                  const isImg = /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);
                  const sizeKb = file.metadata?.size ? `${(file.metadata.size / 1024).toFixed(1)} KB` : "";
                  return (
                    <div key={fullPath} className={styles.mediaCard}>
                      <div className={styles.mediaPreview}>
                        {isImg && signedUrl ? <img src={signedUrl} alt={file.name} /> : <span>{file.name.split(".").pop()?.toUpperCase() || "FILE"}</span>}
                      </div>
                      <div className={styles.mediaMeta}>
                        <span className={styles.mediaName}>{file.name}</span>
                        {sizeKb && <span className={styles.mediaSub}>{sizeKb}</span>}
                        <div className={styles.actions}>
                          {signedUrl && (
                            <button onClick={() => handleCopyUrl(signedUrl)} className={`${styles.actionBtn} ${styles.actionBtnEdit}`}>Copy URL</button>
                          )}
                          <button onClick={() => handleDeleteMedia(fullPath)} className={`${styles.actionBtn} ${styles.actionBtnDelete}`}>Delete</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* --- EDIT INQUIRY MODAL --- */}
      {activeInquiry && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>Edit Inquiry #{activeInquiry.id}</h3>
              <button onClick={() => setActiveInquiry(null)} className={styles.modalClose}>&times;</button>
            </div>
            <form onSubmit={handleUpdateInquiry} className={styles.modalForm}>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Client Name</label>
                  <input type="text" value={activeInquiry.client_name} onChange={(e) => setActiveInquiry((p) => ({ ...p, client_name: e.target.value }))} className={homeStyles.input} required />
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Phone Number</label>
                  <input type="text" value={activeInquiry.phone} onChange={(e) => setActiveInquiry((p) => ({ ...p, phone: e.target.value }))} className={homeStyles.input} required />
                </div>
              </div>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Email Address</label>
                  <input type="email" value={activeInquiry.email} onChange={(e) => setActiveInquiry((p) => ({ ...p, email: e.target.value }))} className={homeStyles.input} required />
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Stage Status</label>
                  <select value={activeInquiry.status} onChange={(e) => setActiveInquiry((p) => ({ ...p, status: e.target.value }))} className={homeStyles.select} required>
                    <option value="Lead">Lead</option>
                    <option value="In Design">In Design</option>
                    <option value="Execution">Execution</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Project Type</label>
                  <select value={activeInquiry.project_type} onChange={(e) => setActiveInquiry((p) => ({ ...p, project_type: e.target.value }))} className={homeStyles.select} required>
                    {!PROJECT_TYPES.includes(activeInquiry.project_type) && (
                      <option value={activeInquiry.project_type}>{activeInquiry.project_type}</option>
                    )}
                    {PROJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Est. Budget</label>
                  <select value={activeInquiry.budget} onChange={(e) => setActiveInquiry((p) => ({ ...p, budget: e.target.value }))} className={homeStyles.select} required>
                    {!BUDGET_RANGES.includes(activeInquiry.budget) && (
                      <option value={activeInquiry.budget}>{activeInquiry.budget}</option>
                    )}
                    {BUDGET_RANGES.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Project Request</label>
                <textarea value={activeInquiry.description || ""} onChange={(e) => setActiveInquiry((p) => ({ ...p, description: e.target.value }))} className={homeStyles.textarea} />
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Follow-up Notes</label>
                <textarea value={activeInquiry.notes || ""} onChange={(e) => setActiveInquiry((p) => ({ ...p, notes: e.target.value }))} className={homeStyles.textarea} placeholder="Record site visits, calls, or quotes..." />
              </div>
              <div className={styles.modalFooter}>
                <button type="button" onClick={() => setActiveInquiry(null)} className={styles.btnCancel}>Cancel</button>
                <button type="submit" className={homeStyles.btnPrimary}>Save Updates</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD INQUIRY MODAL --- */}
      {showAddInquiry && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>Add New Inquiry</h3>
              <button onClick={() => setShowAddInquiry(false)} className={styles.modalClose}>&times;</button>
            </div>
            <form onSubmit={handleAddClient} className={styles.modalForm}>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Client Name</label>
                  <input type="text" value={newClientData.client_name} onChange={(e) => setNewClientData((p) => ({ ...p, client_name: e.target.value }))} className={homeStyles.input} required />
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Phone Number</label>
                  <input type="text" value={newClientData.phone} onChange={(e) => setNewClientData((p) => ({ ...p, phone: e.target.value }))} className={homeStyles.input} required />
                </div>
              </div>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Email Address</label>
                  <input type="email" value={newClientData.email} onChange={(e) => setNewClientData((p) => ({ ...p, email: e.target.value }))} className={homeStyles.input} required />
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Project Category</label>
                  <select value={newClientData.project_type} onChange={(e) => setNewClientData((p) => ({ ...p, project_type: e.target.value }))} className={homeStyles.select} required>
                    <option value="" disabled>Select project type</option>
                    {PROJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Est. Budget</label>
                <select value={newClientData.budget} onChange={(e) => setNewClientData((p) => ({ ...p, budget: e.target.value }))} className={homeStyles.select} required>
                  <option value="" disabled>Select approximate budget</option>
                  {BUDGET_RANGES.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Project Requirements</label>
                <textarea value={newClientData.description} onChange={(e) => setNewClientData((p) => ({ ...p, description: e.target.value }))} className={homeStyles.textarea} />
              </div>
              <div className={styles.modalFooter}>
                <button type="button" onClick={() => setShowAddInquiry(false)} className={styles.btnCancel}>Cancel</button>
                <button type="submit" className={homeStyles.btnPrimary}>Save Inquiry</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- PROJECT MODAL --- */}
      {projectModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>{projectModal.mode === "edit" ? "Edit Project" : "Add New Project"}</h3>
              <button onClick={() => setProjectModal(null)} className={styles.modalClose}>&times;</button>
            </div>
            <form onSubmit={handleSaveProject} className={styles.modalForm}>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Project Title</label>
                  <input type="text" value={projectModal.data.title} onChange={(e) => setProjectModal((m) => ({ ...m, data: { ...m.data, title: e.target.value } }))} className={homeStyles.input} placeholder="e.g. Grand Living Room" required />
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Category</label>
                  <select value={projectModal.data.type} onChange={(e) => setProjectModal((m) => ({ ...m, data: { ...m.data, type: e.target.value } }))} className={homeStyles.select} required>
                    {PORTFOLIO_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Location</label>
                  <input type="text" value={projectModal.data.loc} onChange={(e) => setProjectModal((m) => ({ ...m, data: { ...m.data, loc: e.target.value } }))} className={homeStyles.input} placeholder="e.g. Jubilee Hills" required />
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Area</label>
                  <input type="text" value={projectModal.data.area} onChange={(e) => setProjectModal((m) => ({ ...m, data: { ...m.data, area: e.target.value } }))} className={homeStyles.input} placeholder="e.g. 4,500 sqft" required />
                </div>
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Completion Year</label>
                <input type="number" min="2000" max="2099" value={projectModal.data.year} onChange={(e) => setProjectModal((m) => ({ ...m, data: { ...m.data, year: e.target.value } }))} className={homeStyles.input} required />
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Image URL</label>
                <input type="text" value={projectModal.data.img} onChange={(e) => setProjectModal((m) => ({ ...m, data: { ...m.data, img: e.target.value } }))} className={homeStyles.input} placeholder="https://... or /image.jpg" required />
                <div className={styles.uploadRow} style={{ marginTop: "0.5rem" }}>
                  <label className={styles.csvBtn} style={{ cursor: uploading ? "wait" : "pointer" }}>
                    {uploading ? "Uploading..." : "Upload to Storage"}
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      disabled={uploading}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const up = await uploadFileToStorage(file, "projects");
                        if (up?.url) setProjectModal((m) => ({ ...m, data: { ...m.data, img: up.url } }));
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <p className={styles.uploadHint}>Tip: For permanent public portfolio images, use a permanent HTTPS URL (private Storage signed URLs expire in 1 hour).</p>
                {projectModal.data.img && <img src={projectModal.data.img} alt="Preview" className={styles.modalPreviewImg} />}
              </div>
              <div className={styles.modalFooter}>
                <button type="button" onClick={() => setProjectModal(null)} className={styles.btnCancel}>Cancel</button>
                <button type="submit" className={homeStyles.btnPrimary}>Save Project</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- TESTIMONIAL MODAL --- */}
      {testimonialModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>{testimonialModal.mode === "edit" ? "Edit Testimonial" : "Add Testimonial"}</h3>
              <button onClick={() => setTestimonialModal(null)} className={styles.modalClose}>&times;</button>
            </div>
            <form onSubmit={handleSaveTestimonial} className={styles.modalForm}>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Client Name</label>
                  <input type="text" value={testimonialModal.data.name} onChange={(e) => setTestimonialModal((m) => ({ ...m, data: { ...m.data, name: e.target.value } }))} className={homeStyles.input} required />
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Location</label>
                  <input type="text" value={testimonialModal.data.loc} onChange={(e) => setTestimonialModal((m) => ({ ...m, data: { ...m.data, loc: e.target.value } }))} className={homeStyles.input} placeholder="e.g. Banjara Hills" required />
                </div>
              </div>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Role / Property</label>
                  <input type="text" value={testimonialModal.data.role} onChange={(e) => setTestimonialModal((m) => ({ ...m, data: { ...m.data, role: e.target.value } }))} className={homeStyles.input} placeholder="e.g. Villa Owner" required />
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Star Rating</label>
                  <select value={testimonialModal.data.rating} onChange={(e) => setTestimonialModal((m) => ({ ...m, data: { ...m.data, rating: Number(e.target.value) } }))} className={homeStyles.select}>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                  </select>
                </div>
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Review Text</label>
                <textarea value={testimonialModal.data.review} onChange={(e) => setTestimonialModal((m) => ({ ...m, data: { ...m.data, review: e.target.value } }))} className={homeStyles.textarea} required />
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Avatar Image URL (optional)</label>
                <input type="text" value={testimonialModal.data.img} onChange={(e) => setTestimonialModal((m) => ({ ...m, data: { ...m.data, img: e.target.value } }))} className={homeStyles.input} placeholder="https://... (uses default avatar if blank)" />
              </div>
              <div className={styles.modalFooter}>
                <button type="button" onClick={() => setTestimonialModal(null)} className={styles.btnCancel}>Cancel</button>
                <button type="submit" className={homeStyles.btnPrimary}>Save Testimonial</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- BLOG ARTICLE MODAL --- */}
      {postModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent} style={{ maxWidth: "760px" }}>
            <div className={styles.modalHeader}>
              <h3>{postModal.mode === "edit" ? "Edit Blog Article" : "Write New Article"}</h3>
              <button onClick={() => setPostModal(null)} className={styles.modalClose}>&times;</button>
            </div>
            <form onSubmit={handleSavePost} className={styles.modalForm}>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Article Title</label>
                  <input
                    type="text"
                    value={postModal.data.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setPostModal((m) => ({
                        ...m,
                        data: {
                          ...m.data,
                          title,
                          slug: m.mode === "add"
                            ? title.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").slice(0, 80)
                            : m.data.slug,
                        },
                      }));
                    }}
                    className={homeStyles.input}
                    placeholder="e.g. Modern Minimalist Luxury in 2026"
                    required
                  />
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>URL Slug</label>
                  <input
                    type="text"
                    value={postModal.data.slug}
                    onChange={(e) => setPostModal((m) => ({ ...m, data: { ...m.data, slug: e.target.value } }))}
                    className={homeStyles.input}
                    placeholder="modern-minimalist-luxury-2026"
                    required
                  />
                </div>
              </div>
              <div className={homeStyles.formGrid}>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Category Tag</label>
                  <select value={postModal.data.tag} onChange={(e) => setPostModal((m) => ({ ...m, data: { ...m.data, tag: e.target.value } }))} className={homeStyles.select}>
                    {!BLOG_TAGS.includes(postModal.data.tag) && (
                      <option value={postModal.data.tag}>{postModal.data.tag}</option>
                    )}
                    {BLOG_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className={homeStyles.formGroup}>
                  <label className={homeStyles.label}>Author</label>
                  <input type="text" value={postModal.data.author} onChange={(e) => setPostModal((m) => ({ ...m, data: { ...m.data, author: e.target.value } }))} className={homeStyles.input} />
                </div>
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Cover Image URL</label>
                <input type="text" value={postModal.data.img} onChange={(e) => setPostModal((m) => ({ ...m, data: { ...m.data, img: e.target.value } }))} className={homeStyles.input} placeholder="https://..." required />
                <div className={styles.uploadRow} style={{ marginTop: "0.5rem" }}>
                  <label className={styles.csvBtn} style={{ cursor: uploading ? "wait" : "pointer" }}>
                    {uploading ? "Uploading..." : "Upload Cover to Storage"}
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      disabled={uploading}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const up = await uploadFileToStorage(file, "projects");
                        if (up?.url) setPostModal((m) => ({ ...m, data: { ...m.data, img: up.url } }));
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                {postModal.data.img && <img src={postModal.data.img} alt="Cover preview" className={styles.modalPreviewImg} />}
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Short Excerpt / Summary</label>
                <textarea value={postModal.data.excerpt} onChange={(e) => setPostModal((m) => ({ ...m, data: { ...m.data, excerpt: e.target.value } }))} className={homeStyles.textarea} placeholder="Brief 1-2 sentence preview shown at the top of the article..." />
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Full Article Content (separate paragraphs with a blank line)</label>
                <textarea value={postModal.data.content} onChange={(e) => setPostModal((m) => ({ ...m, data: { ...m.data, content: e.target.value } }))} className={homeStyles.textarea} style={{ minHeight: "200px" }} placeholder="Write the full blog article here..." required />
              </div>
              <div className={homeStyles.formGroup} style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <input
                  id="post-published"
                  type="checkbox"
                  checked={Boolean(postModal.data.published)}
                  onChange={(e) => setPostModal((m) => ({ ...m, data: { ...m.data, published: e.target.checked } }))}
                />
                <label htmlFor="post-published" className={homeStyles.label} style={{ margin: 0, cursor: "pointer" }}>
                  Published (visible on the public website)
                </label>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" onClick={() => setPostModal(null)} className={styles.btnCancel}>Cancel</button>
                <button type="submit" className={homeStyles.btnPrimary}>{postModal.data.published ? "Save & Publish" : "Save Draft"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- FAQ MODAL --- */}
      {faqModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3>{faqModal.mode === "edit" ? "Edit FAQ" : "Add FAQ"}</h3>
              <button onClick={() => setFaqModal(null)} className={styles.modalClose}>&times;</button>
            </div>
            <form onSubmit={handleSaveFaq} className={styles.modalForm}>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Question</label>
                <input type="text" value={faqModal.data.q} onChange={(e) => setFaqModal((m) => ({ ...m, data: { ...m.data, q: e.target.value } }))} className={homeStyles.input} required />
              </div>
              <div className={homeStyles.formGroup}>
                <label className={homeStyles.label}>Answer</label>
                <textarea value={faqModal.data.a} onChange={(e) => setFaqModal((m) => ({ ...m, data: { ...m.data, a: e.target.value } }))} className={homeStyles.textarea} style={{ minHeight: "140px" }} required />
              </div>
              <div className={styles.modalFooter}>
                <button type="button" onClick={() => setFaqModal(null)} className={styles.btnCancel}>Cancel</button>
                <button type="submit" className={homeStyles.btnPrimary}>Save FAQ</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
