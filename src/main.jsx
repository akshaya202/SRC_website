import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, motion } from "framer-motion";
import founderPhoto from "../assets/founder.jpg.jpeg";
import cofounderPhoto from "../assets/cofounder.jpg.jpeg";
import {
  ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronLeft,
  ChevronRight, Clock3, Facebook, ImagePlus, Instagram, Layers3, LockKeyhole, Menu, MessageCircle,
  MoveUpRight, Play, Plus, ShieldCheck, Sparkles, Trash2, Upload, X,
} from "lucide-react";
import "./styles.css";

const image = (id, width = 1000) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;
const whatsappLink = (message) => {
  const number = import.meta.env.VITE_WHATSAPP_NUMBER?.replace(/\D/g, "") || "";
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
};
const serviceOptions = [
  "Residential Construction",
  "Commercial Construction",
  "Interior Designing",
  "Modular Kitchen",
  "Bedroom & Living Room Interiors",
  "Home Renovation",
  "Office Interiors",
  "Architectural Design",
];
const galleryImages = [
  ["photo-1600607687939-ce8a6c25118c", "Light-filled living"],
  ["photo-1600210492486-724fe5c67fb0", "Quiet, considered details"],
  ["photo-1600585154340-be6161a56a0c", "A kitchen made for gathering"],
  ["photo-1497366754035-f200968a6e72", "Spaces to do your best work"],
  ["photo-1600566753086-00f18fb6b3ea", "A home, reimagined"],
  ["photo-1616486338812-3dadae4b4ace", "Comfort in every corner"],
];
const fallbackGalleryItems = galleryImages.map(([photo, title]) => ({
  _id: photo, title, url: image(photo, 1000), type: "image",
}));
const categories = ["All", "Residential", "Commercial", "Interiors", "Renovation"];

async function api(url, options = {}) {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = {
    ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };
  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "same-origin",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const error = new Error(body.message || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}

function Wordmark({ light = false }) {
  return <a className={`wordmark ${light ? "wordmark-light" : ""}`} href="#home" aria-label="SRC Builds & Design home">
    <span className="wordmark-mark">SRC<span>.</span></span><span className="wordmark-sub">BUILDS & DESIGN</span>
  </a>;
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const links = [["About", "#about"], ["Our people", "#team"], ["Gallery", "#gallery"]];
  return <header className={`site-header ${scrolled ? "header-scrolled" : ""}`}>
    <div className="header-inner"><Wordmark />
      <nav className="desktop-nav" aria-label="Main navigation">
        {links.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
        <a className="nav-admin" href="/admin"><LockKeyhole size={13} /> Admin</a>
        <a className="nav-cta" href="#contact">Let’s talk <ArrowUpRight size={14} /></a>
      </nav>
      <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
        {menuOpen ? <X /> : <Menu />}
      </button>
    </div>
    <AnimatePresence>{menuOpen && <motion.nav className="mobile-nav" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
      {[...links, ["Contact", "#contact"], ["Admin", "/admin"]].map(([label, href]) => <a key={label} href={href} onClick={() => setMenuOpen(false)}>{label}<ArrowUpRight size={15} /></a>)}
    </motion.nav>}</AnimatePresence>
  </header>;
}

function SectionHeading({ eyebrow, title, copy, light = false }) {
  return <div className={`section-heading ${light ? "section-heading-light" : ""}`}>
    <p className="eyebrow"><span />{eyebrow}</p><h2>{title}</h2>{copy && <p className="section-copy">{copy}</p>}
  </div>;
}

function WhatsAppButton() {
  return <a className="whatsapp-float" href={whatsappLink("Hello SRC Builds & Design, I'd love to discuss a project.")} target="_blank" rel="noreferrer" aria-label="Start a WhatsApp conversation">
    <MessageCircle size={20} /><span>Let’s chat</span>
  </a>;
}

function Hero() {
  return <section className="hero" id="home">
    <div className="hero-image" />
    <div className="hero-content">
      <motion.p className="eyebrow eyebrow-light" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }}><span />A better way to build</motion.p>
      <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .25 }}>Building dreams,<br /><em>designing spaces.</em></motion.h1>
      <motion.p className="hero-copy" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .4 }}>Thoughtful construction and interior design, made personal. We bring your ideas to life with care, clarity and craftsmanship.</motion.p>
      <motion.div className="hero-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .52 }}>
        <a href="#contact" className="button button-gold">Get a free quote <ArrowUpRight size={16} /></a>
        <a href="#team" className="hero-text-link">Meet our people <ArrowDown size={15} /></a>
      </motion.div>
    </div>
    <div className="hero-note"><span>01 — 08</span><span>From first sketch to final touch</span><span className="hero-note-line" /></div>
    <div className="hero-scroll"><span>Scroll to discover</span><ArrowDown size={14} /></div>
  </section>;
}

function About() {
  const values = [["01", "One team, start to finish"], ["02", "Built around your needs"], ["03", "Care in every detail"]];
  return <section className="about-section section-pad" id="about">
    <div className="about-layout">
      <div className="about-photo-wrap"><img src={image("photo-1600607687920-4e2a09cf159d", 1000)} alt="Warm, modern living space designed with natural materials" loading="lazy" />
        <div className="about-photo-caption"><span>Places with purpose.</span><span>SRC / 01</span></div>
        <div className="about-stamp"><span>DESIGNED<br />WITH INTENTION</span><Sparkles size={18} /></div>
      </div>
      <div className="about-copy">
        <SectionHeading eyebrow="A little about us" title={<>Good spaces<br /><em>start with listening.</em></>} />
        <p>SRC Builds & Design brings construction, architecture and interior design together under one roof. From the first conversation to the finishing touches, we make the journey to a more considered space feel clear, collaborative and genuinely personal.</p>
        <p>Our vision is simple: create places that look beautiful, work effortlessly and feel like they could belong to no one else. Our mission is to deliver that promise with honest guidance, thoughtful planning and care at every stage.</p>
        <div className="values-list">{values.map(([n, v]) => <div key={n}><span>{n}</span><strong>{v}</strong><Check size={16} /></div>)}</div>
        <a href="#contact" className="text-link">Get to know our approach <ArrowRight size={16} /></a>
      </div>
    </div>
    <div className="stats-row"><div><strong>One</strong><span>thoughtful team</span></div><div><strong>Every</strong><span>detail considered</span></div><div><strong>Yours</strong><span>from day one</span></div><div className="stats-note">A more personal approach to building and design.</div></div>
  </section>;
}

function Team() {
  const founders = [
    { name: "N.Anil Reddy", role: "Founder", photo: founderPhoto },
    { name: "N.Chethana Reddy", role: "Co-founder", photo: cofounderPhoto },
  ];
  return <section className="team-section section-pad" id="team">
    <div className="team-heading"><SectionHeading eyebrow="Meet our people" title={<>The people behind<br /><em>SRC Builds & Design.</em></>} copy="Get to know the founders leading SRC Builds & Design." /></div>
    <div className="team-grid">{founders.map((person, index) => <article className="team-card" key={person.name}>
      <div className="team-photo"><img src={person.photo} alt={`Portrait of ${person.name}`} loading="lazy" /><span>0{index + 1}</span></div>
      <div className="team-info"><p className="eyebrow"><span />{person.role}</p><h3>{person.name}</h3></div>
    </article>)}</div>
  </section>;
}

function Gallery() {
  const [lightbox, setLightbox] = useState(null);
  const [items, setItems] = useState(fallbackGalleryItems);
  useEffect(() => {
    Promise.all([
      api("/api/gallery").catch((error) => {
        console.error("Could not load gallery uploads.", error);
        return [];
      }),
      api("/api/projects").catch((error) => {
        console.error("Could not load gallery projects.", error);
        return [];
      }),
    ]).then(([uploaded, projects]) => {
      setItems([
        ...projects.map((project) => ({
          _id: `project-${project._id}`,
          title: project.title,
          url: project.image,
          type: "image",
          description: project.description,
          category: project.category,
          location: project.location,
          year: project.year,
        })),
        ...uploaded,
        ...fallbackGalleryItems,
      ]);
    });
  }, []);
  return <section className="gallery-section section-pad" id="gallery">
    <div className="gallery-heading"><SectionHeading eyebrow="A closer look" title={<>Made to feel<br /><em>like your own.</em></>} copy="The materials, the light, the in-between moments. A few details from spaces designed to be lived in." />
      <div className="gallery-controls"><span>01 — {String(items.length).padStart(2, "0")}</span><span className="gallery-control-line" /></div>
    </div>
    <div className="gallery-grid">{items.map((item, index) => <button key={item._id} className={`gallery-tile gallery-tile-${index + 1}`} onClick={() => setLightbox(index)} aria-label={`View ${item.title}`}>
      {item.type === "video" ? <><video src={item.url} muted loop autoPlay playsInline preload="metadata" /><span className="gallery-video-icon"><Play size={18} fill="currentColor" /></span></> : <img src={item.url} alt={item.title} loading="lazy" />}
      <span className="gallery-label">
        <span><strong>{item.title}</strong>{item.category && <small>{[item.category, item.location, item.year].filter(Boolean).join(" · ")}</small>}</span>
        <ArrowUpRight size={15} />
      </span>
    </button>)}</div>
    <AnimatePresence>{lightbox !== null && <motion.div className="lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLightbox(null)}>
      <button aria-label="Close image" className="lightbox-close"><X /></button>
      <button aria-label="Previous item" className="lightbox-prev" onClick={(event) => { event.stopPropagation(); setLightbox((lightbox + items.length - 1) % items.length); }}><ChevronLeft /></button>
      {items[lightbox].type === "video" ?
        <video className="lightbox-media" src={items[lightbox].url} controls autoPlay onClick={(event) => event.stopPropagation()} /> :
        <img className="lightbox-media" src={items[lightbox].url.replace("w=1000", "w=1600")} alt={items[lightbox].title} />}
      <button aria-label="Next item" className="lightbox-next" onClick={(event) => { event.stopPropagation(); setLightbox((lightbox + 1) % items.length); }}><ChevronRight /></button>
      <p><strong>{items[lightbox].title}</strong>{items[lightbox].description && <small>{[items[lightbox].category, items[lightbox].location, items[lightbox].year].filter(Boolean).join(" · ")}<br />{items[lightbox].description}</small>}</p>
    </motion.div>}</AnimatePresence>
  </section>;
}

function Contact() {
  const [form, setForm] = useState({ name: "", phone: "", email: "", service: "", location: "", message: "" });
  const [state, setState] = useState({ status: "idle", message: "" });
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    setState({ status: "loading", message: "" });
    try {
      const result = await api("/api/enquiries", { method: "POST", body: JSON.stringify(form) });
      setState({ status: "success", message: result.message });
      setForm({ name: "", phone: "", email: "", service: "", location: "", message: "" });
    } catch (error) {
      setState({ status: "error", message: error.message });
    }
  }
  return <section className="contact-section section-pad" id="contact">
    <div className="contact-layout"><div className="contact-intro"><SectionHeading eyebrow="Your next chapter" title={<>Let’s make room<br /><em>for something good.</em></>} copy="Tell us a little about what you have in mind. We’ll take it from there — with a real conversation, a clear next step and no pressure." />
      <div className="contact-detail"><span className="contact-detail-icon"><MessageCircle size={17} /></span><span><small>Prefer a quick chat?</small><a href={whatsappLink("Hello SRC Builds & Design, I'd love to talk about a project.")} target="_blank" rel="noreferrer">Message us on WhatsApp <ArrowUpRight size={14} /></a></span></div>
      <div className="contact-detail"><span className="contact-detail-icon"><Clock3 size={17} /></span><span><small>Good to know</small><strong>We’ll get back to you as soon as we can.</strong></span></div>
      <div className="contact-note"><ShieldCheck size={16} /><span>Your details stay private and are only used to respond to your enquiry.</span></div>
    </div>
    <form className="contact-form" onSubmit={submit}>
      <p className="form-heading">A few details to get us started<span>* Required fields</span></p>
      <div className="form-grid">
        <label>Your name *<input name="name" autoComplete="name" value={form.name} onChange={update} placeholder="How should we address you?" required maxLength={100} /></label>
        <label>Phone number *<input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={update} placeholder="+1 (555) 000-0000" required pattern="[+()0-9 .-]{7,30}" title="Enter a valid phone number" maxLength={30} /></label>
        <label>Email address *<input name="email" type="email" autoComplete="email" value={form.email} onChange={update} placeholder="you@example.com" required maxLength={254} /></label>
        <label>Service you’re interested in *<span className="select-wrap"><select name="service" value={form.service} onChange={update} required><option value="" disabled>Select a service</option>{serviceOptions.map((title) => <option key={title}>{title}</option>)}</select><ChevronDown size={15} /></span></label>
        <label className="form-wide">Project location *<input name="location" autoComplete="address-level2" value={form.location} onChange={update} placeholder="City or area" required maxLength={150} /></label>
        <label className="form-wide">Tell us a little about your project *<textarea name="message" value={form.message} onChange={update} placeholder="What are you hoping to create?" rows="4" required maxLength={3000} /></label>
      </div>
      {state.message && <p className={`form-message ${state.status}`} role="status">{state.message}</p>}
      <div className="form-submit"><span>By sending this form, you agree to be contacted about your project.</span><button className="button button-dark" type="submit" disabled={state.status === "loading"}>{state.status === "loading" ? "Sending…" : "Send your enquiry"} <ArrowUpRight size={16} /></button></div>
    </form></div>
  </section>;
}

function Footer() {
  return <footer className="site-footer"><div className="footer-main">
    <div className="footer-brand"><Wordmark light /><p>Thoughtful construction and interior design, made personal.</p><div className="social-links"><a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={16} /></a><a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook size={16} /></a><a href="https://www.pinterest.com/" target="_blank" rel="noreferrer" aria-label="Pinterest"><Layers3 size={16} /></a></div></div>
    <div className="footer-nav"><span>Explore</span><a href="#about">About us</a><a href="#team">Our people</a><a href="#gallery">Gallery</a></div>
    <div className="footer-nav"><span>Start something</span><a href="#contact">Request a quote <ArrowUpRight size={13} /></a><a href="#contact">Talk about your project <ArrowUpRight size={13} /></a><a href={whatsappLink("Hello SRC Builds & Design")} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={13} /></a></div>
    <div className="footer-signoff"><span>Spaces shaped around you.</span><a href="#home" aria-label="Back to top"><MoveUpRight size={20} /></a></div>
  </div><div className="footer-bottom"><span>© {new Date().getFullYear()} SRC Builds & Design. All rights reserved.</span><span>Built with care, from the ground up.</span><a href="/admin">Admin</a></div></footer>;
}

const blankProject = { title: "", category: "Residential", location: "", year: String(new Date().getFullYear()), description: "", image: "", featured: false };
function Admin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [projects, setProjects] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [galleryItems, setGalleryItems] = useState([]);
  const [tab, setTab] = useState("enquiries");
  const [editing, setEditing] = useState(null);
  const [projectForm, setProjectForm] = useState(blankProject);
  const [projectFile, setProjectFile] = useState(null);
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaFile, setMediaFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api("/api/admin/session").then(() => {
      if (active) setAuthenticated(true);
    }).catch((err) => {
      if (active && err.status !== 401) setError(err.message);
    }).finally(() => {
      if (active) setAuthReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  async function loadDashboard() {
    const [projectRows, enquiryRows, mediaRows] = await Promise.all([
      api("/api/projects"),
      api("/api/admin/enquiries"),
      api("/api/gallery"),
    ]);
    setProjects(projectRows);
    setEnquiries(enquiryRows);
    setGalleryItems(mediaRows);
  }
  useEffect(() => {
    if (authenticated) {
      loadDashboard().catch((err) => {
        setError(err.message);
        if (err.status === 401) setAuthenticated(false);
      });
    }
  }, [authenticated]);
  async function logout() {
    try {
      await api("/api/admin/logout", { method: "POST" });
      setAuthenticated(false);
    } catch (err) {
      setError(err.message);
    }
  }
  async function login(event) {
    event.preventDefault(); setError("");
    try {
      await api("/api/admin/login", { method: "POST", body: JSON.stringify(credentials) });
      setAuthenticated(true);
      setCredentials({ email: "", password: "" });
    } catch (err) { setError(err.message); }
  }
  async function saveProject(event) {
    event.preventDefault(); setError(""); setNotice("");
    if (!editing && !projectFile) {
      setError("Choose a project image before saving.");
      return;
    }
    const body = new FormData();
    for (const field of ["title", "category", "location", "year", "description"]) {
      body.append(field, projectForm[field]);
    }
    body.append("featured", String(Boolean(projectForm.featured)));
    if (projectFile) body.append("image", projectFile);
    try {
      const path = editing ? `/api/admin/projects/${editing}` : "/api/admin/projects";
      await api(path, { method: editing ? "PATCH" : "POST", body });
      setNotice(editing ? "Project updated." : "Project added.");
      setProjectForm(blankProject); setProjectFile(null); setEditing(null); event.target.reset(); await loadDashboard();
    } catch (err) { setError(err.message); }
  }
  async function removeProject(project) {
    if (!window.confirm(`Remove "${project.title}" from the portfolio?`)) return;
    try { await api(`/api/admin/projects/${project._id}`, { method: "DELETE" }); await loadDashboard(); setNotice("Project removed."); }
    catch (err) { setError(err.message); }
  }
  async function removeEnquiry(item) {
    if (!window.confirm(`Delete the enquiry from "${item.name}"?`)) return;
    setError(""); setNotice("");
    try {
      await api(`/api/admin/enquiries/${item._id}`, { method: "DELETE" });
      await loadDashboard();
      setNotice("Enquiry deleted.");
    } catch (err) { setError(err.message); }
  }
  async function updateStatus(id, status) {
    try { await api(`/api/admin/enquiries/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); await loadDashboard(); }
    catch (err) { setError(err.message); }
  }
  async function uploadMedia(event) {
    event.preventDefault(); setError(""); setNotice("");
    if (!mediaFile) { setError("Choose an image or video to upload."); return; }
    const body = new FormData();
    body.append("title", mediaTitle.trim());
    body.append("media", mediaFile);
    setUploading(true);
    try {
      await api("/api/admin/gallery", { method: "POST", body });
      setNotice("Media uploaded and added to the home gallery.");
      setMediaTitle(""); setMediaFile(null); event.target.reset();
      await loadDashboard();
    } catch (err) { setError(err.message); }
    finally { setUploading(false); }
  }
  async function removeMedia(item) {
    if (!window.confirm(`Remove "${item.title}" from the home gallery?`)) return;
    setError(""); setNotice("");
    try {
      await api(`/api/admin/gallery/${item._id}`, { method: "DELETE" });
      setGalleryItems(galleryItems.filter((media) => media._id !== item._id));
      setNotice("Media removed from the home gallery.");
    } catch (err) { setError(err.message); }
  }
  if (!authReady) return <main className="admin-login-page"><div className="admin-login-card"><Wordmark /><p className="eyebrow"><span />Private access</p><h1>Checking access…</h1></div></main>;
  if (!authenticated) return <main className="admin-login-page"><a className="admin-back" href="/">← Back to website</a><form className="admin-login-card" onSubmit={login}><Wordmark /><p className="eyebrow"><span />Private access</p><h1>Welcome back.</h1><p>Sign in to manage project enquiries and showcase work.</p>
    <label>Email address<input type="email" value={credentials.email} onChange={(event) => setCredentials({ ...credentials, email: event.target.value })} autoComplete="username" required /></label>
    <label>Password<input type="password" value={credentials.password} onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} autoComplete="current-password" required /></label>
    {error && <p className="form-message error" role="alert">{error}</p>}<button className="button button-dark" type="submit">Sign in <ArrowRight size={16} /></button>
  </form></main>;
  return <main className="admin-page"><header className="admin-header"><Wordmark /><a href="/">View website <ArrowUpRight size={15} /></a><button onClick={logout}>Sign out</button></header>
    <div className="admin-content"><div className="admin-title"><div><p className="eyebrow"><span />Workspace</p><h1>Good work starts here.</h1><p>Manage your project showcase and client enquiries.</p></div>{tab === "projects" && <button className="button button-dark" onClick={() => { setEditing(null); setProjectForm(blankProject); }}> <Plus size={16} /> Add a project</button>}</div>
    {error && <p className="form-message error">{error}</p>}{notice && <p className="form-message success">{notice}</p>}
    <div className="admin-tabs"><button className={tab === "enquiries" ? "admin-tab-active" : ""} onClick={() => setTab("enquiries")}>Enquiries <span>{enquiries.length}</span></button><button className={tab === "projects" ? "admin-tab-active" : ""} onClick={() => setTab("projects")}>Projects <span>{projects.length}</span></button><button className={tab === "gallery" ? "admin-tab-active" : ""} onClick={() => setTab("gallery")}>Home gallery <span>{galleryItems.length}</span></button></div>
    {tab === "enquiries" ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Client</th><th>Service & project</th><th>Received</th><th>Status</th><th>Actions</th></tr></thead><tbody>{enquiries.map((item) => <tr key={item._id}><td><strong>{item.name}</strong><a href={`mailto:${item.email}`}>{item.email}</a><a href={`tel:${item.phone}`}>{item.phone}</a></td><td><strong>{item.service}</strong><span>{item.location}</span><p>{item.message}</p></td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td><select value={item.status} onChange={(event) => updateStatus(item._id, event.target.value)} aria-label={`Status for ${item.name}`}><option>Pending</option><option>Contacted</option><option>Completed</option></select></td><td><button className="admin-delete" onClick={() => removeEnquiry(item)} aria-label={`Delete enquiry from ${item.name}`}><Trash2 size={16} /></button></td></tr>)}</tbody></table>{enquiries.length === 0 && <p className="admin-empty">No enquiries yet. New submissions will appear here.</p>}</div> :
      tab === "projects" ? <div className="admin-projects-layout"><form className="admin-project-form" onSubmit={saveProject}><h2>{editing ? "Edit project" : "Add a project"}</h2>
        <label>Project title<input required maxLength={120} value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} /></label>
        <label>Category<select value={projectForm.category} onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}>{categories.slice(1).map((category) => <option key={category}>{category}</option>)}</select></label>
        <label>Location<input required maxLength={150} value={projectForm.location} onChange={(e) => setProjectForm({ ...projectForm, location: e.target.value })} /></label>
        <label>Year<input required maxLength={4} value={projectForm.year} onChange={(e) => setProjectForm({ ...projectForm, year: e.target.value })} /></label>
        <label>Project image (JPG, PNG or WEBP)<input type="file" accept="image/jpeg,image/png,image/webp" required={!editing} onChange={(event) => setProjectFile(event.target.files?.[0] || null)} /></label>
        {editing && <p className="admin-upload-help">Leave the image blank to keep the current project image.</p>}
        <label>Description<textarea required maxLength={1000} rows="3" value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} /></label>
        <label className="admin-featured"><input type="checkbox" checked={projectForm.featured} onChange={(e) => setProjectForm({ ...projectForm, featured: e.target.checked })} /> Feature this project</label>
        <button className="button button-dark" type="submit">{editing ? "Save changes" : "Add to portfolio"} <ArrowRight size={15} /></button>{editing && <button className="admin-cancel" type="button" onClick={() => { setEditing(null); setProjectForm(blankProject); setProjectFile(null); }}>Cancel</button>}
      </form><div className="admin-project-list">{projects.map((project) => <div className="admin-project-item" key={project._id}><img src={project.image} alt="" /><span><strong>{project.title}</strong><small>{project.category} · {project.year}</small></span><button onClick={() => { setEditing(project._id); setProjectForm({ ...project, featured: Boolean(project.featured) }); setProjectFile(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button><button className="admin-delete" onClick={() => removeProject(project)} aria-label={`Delete ${project.title}`}>Delete</button></div>)}</div></div> :
      <div className="admin-media-layout"><form className="admin-project-form" onSubmit={uploadMedia}><h2><ImagePlus size={18} /> Add to home gallery</h2>
        <label>Gallery caption<input required maxLength={120} value={mediaTitle} onChange={(event) => setMediaTitle(event.target.value)} placeholder="e.g. A light-filled living room" /></label>
        <label>Image or video<input required type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={(event) => setMediaFile(event.target.files?.[0] || null)} /></label>
        <p className="admin-upload-help">JPG, PNG, WEBP, MP4 or WEBM. Maximum file size: 50 MB.</p>
        <button className="button button-dark" type="submit" disabled={uploading}><Upload size={15} />{uploading ? "Uploading…" : "Upload to gallery"} <ArrowRight size={15} /></button>
      </form><div className="admin-media-grid">{galleryItems.map((item) => <article className="admin-media-card" key={item._id}>
        {item.type === "video" ? <video src={item.url} muted playsInline preload="metadata" /> : <img src={item.url} alt={item.title} />}
        <div><span><strong>{item.title}</strong><small>{item.type === "video" ? "Video" : "Image"}</small></span><button className="admin-delete" onClick={() => removeMedia(item)} aria-label={`Remove ${item.title}`}><Trash2 size={16} /></button></div>
      </article>)}
      {galleryItems.length === 0 && <p className="admin-empty">No uploaded media yet. Add an image or video to show it in the home gallery.</p>}</div></div>}
    </div></main>;
}

function Website() {
  return <><Header /><main className="min-h-screen bg-paper text-ink"><Hero /><About /><Team /><Gallery /><Contact /></main><Footer /><WhatsAppButton /></>;
}

function App() {
  const isAdmin = window.location.pathname.replace(/\/+$/, "") === "/admin";
  return isAdmin ? <Admin /> : <Website />;
}

createRoot(document.getElementById("root")).render(<React.StrictMode><App /></React.StrictMode>);
