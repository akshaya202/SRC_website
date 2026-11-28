import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { adminSupabase, supabase } from "./supabase.js";

const app = express();
const port = Number(process.env.PORT || 4000);
const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const uploadDirectory = path.join(appRoot, "uploads");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const adminCookieName = "src_admin_session";
const adminSessionIssuer = "src-builds-admin";
const adminSessionDuration = 8 * 60 * 60 * 1000;
const adminCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
  maxAge: adminSessionDuration,
};
const allowedServices = [
  "Residential Construction",
  "Commercial Construction",
  "Interior Designing",
  "Modular Kitchen",
  "Bedroom & Living Room Interiors",
  "Home Renovation",
  "Office Interiors",
  "Architectural Design",
  "Other",
];
const projectCategories = [
  "Residential",
  "Commercial",
  "Interiors",
  "Renovation",
];
const mediaTypes = {
  "image/jpeg": { extension: ".jpg", type: "image" },
  "image/png": { extension: ".png", type: "image" },
  "image/webp": { extension: ".webp", type: "image" },
  "video/mp4": { extension: ".mp4", type: "video" },
  "video/webm": { extension: ".webm", type: "video" },
};
const projectImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

const galleryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => callback(null, Boolean(mediaTypes[file.mimetype])),
});
const projectImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!projectImageTypes.has(file.mimetype)) {
      const error = new Error("Choose a JPG, PNG or WEBP project image.");
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  },
});

function hasValidSignature(buffer, mimeType) {
  const header = buffer.subarray(0, 12);
  if (mimeType === "image/jpeg") return header.length >= 3 && header.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (mimeType === "image/png") return header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mimeType === "image/webp") return header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP";
  if (mimeType === "video/mp4") return header.length >= 8 && header.toString("ascii", 4, 8) === "ftyp";
  if (mimeType === "video/webm") return header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return false;
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const projectIdPattern = /^(legacy|gallery)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

function parseProjectId(value) {
  const match = projectIdPattern.exec(value);
  return match ? { source: match[1].toLowerCase(), id: match[2] } : null;
}

function mapEnquiry(row) {
  return {
    _id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    service: row.service,
    location: row.location,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProject(row, source = "legacy") {
  return {
    _id: `${source}-${row.id}`,
    title: row.title,
    category: row.category,
    location: row.location,
    year: row.year,
    description: row.description,
    image: row.image,
    featured: row.featured,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGalleryProject(row) {
  return {
    _id: `gallery-${row.id}`,
    title: row.title,
    category: row.category,
    location: row.location || "",
    year: row.year || "",
    description: row.description || "",
    image: row.url,
    featured: Boolean(row.featured),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGalleryItem(row) {
  return {
    _id: row.id,
    title: row.title,
    filename: row.filename,
    url: row.url,
    type: row.type,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseProject(body, { partial = false, requireImage = !partial } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const project = {};
  const stringFields = {
    title: 120,
    location: 150,
    year: 4,
    description: 1000,
  };

  for (const [field, maxLength] of Object.entries(stringFields)) {
    if (partial && !Object.hasOwn(body, field)) continue;
    if (typeof body[field] !== "string") return null;
    const value = body[field].trim();
    if (!value || value.length > maxLength) return null;
    project[field] = value;
  }
  if (typeof body.image === "string" && body.image.trim()) {
    project.image = body.image.trim();
  } else if (requireImage) {
    return null;
  }
  if (project.image && (!/^https:\/\/[^\s]+$/i.test(project.image) || project.image.length > 2000)) return null;
  if (!partial || Object.hasOwn(body, "category")) {
    if (!projectCategories.includes(body.category)) return null;
    project.category = body.category;
  }
  if (!partial || Object.hasOwn(body, "featured")) {
    const featured = body.featured === "true"
      ? true
      : body.featured === "false"
        ? false
        : body.featured;
    if (featured !== undefined && typeof featured !== "boolean") return null;
    project.featured = featured ?? false;
  }
  return Object.keys(project).length ? project : null;
}

async function removeGalleryFile(client, filename) {
  const { error } = await client.storage.from("gallery").remove([filename]);
  if (error) throw error;
}

async function uploadProjectImage(client, file) {
  if (!projectImageTypes.has(file.mimetype) || !hasValidSignature(file.buffer, file.mimetype)) {
    const error = new Error("Choose a valid JPG, PNG or WEBP project image.");
    error.statusCode = 400;
    throw error;
  }
  const extension = mediaTypes[file.mimetype].extension;
  const filename = `projects/${randomUUID()}${extension}`;
  const { error } = await client.storage.from("gallery").upload(filename, file.buffer, {
    contentType: file.mimetype,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;
  const { data } = client.storage.from("gallery").getPublicUrl(filename);
  return { filename, url: data.publicUrl };
}

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE"],
  }),
);
app.use(express.json({ limit: "20kb" }));

const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many enquiries from this connection. Please try again later." },
});

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: "Too many sign-in attempts. Please try again later." },
});

function getCookie(req, name) {
  for (const entry of (req.headers.cookie || "").split(";")) {
    const separator = entry.indexOf("=");
    if (separator > 0 && entry.slice(0, separator).trim() === name) {
      return entry.slice(separator + 1).trim();
    }
  }
  return null;
}

function requireAdmin(req, res, next) {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return res.status(503).json({ message: "Admin authentication is not configured on the server." });
  }
  const token = getCookie(req, adminCookieName);
  if (!token) return res.status(401).json({ message: "Admin sign-in is required." });
  try {
    const payload = jwt.verify(token, jwtSecret, {
      algorithms: ["HS256"],
      issuer: adminSessionIssuer,
      audience: adminSessionIssuer,
    });
    if (typeof payload !== "object" || payload.sub !== "admin") {
      return res.status(401).json({ message: "Admin sign-in is required." });
    }
    req.supabase = adminSupabase;
    return next();
  } catch {
    return res.status(401).json({ message: "Your Admin session is invalid or expired. Please sign in again." });
  }
}

app.get("/api/health", async (_req, res, next) => {
  try {
    const tableColumns = {
      enquiries: "id,name,email,phone,service,location,message,status,created_at",
      gallery: "id,title,description,category,location,year,featured,filename,url,type,created_at,updated_at",
      projects: "id,title,category,location,year,description,image,image_path,featured,created_at,updated_at",
    };
    const checks = await Promise.all(Object.entries(tableColumns).map(async ([table, columns]) => ({
      table,
      ...await adminSupabase.from(table).select(columns).limit(1),
    })));
    const schemaIssues = checks
      .filter(({ error }) => ["PGRST205", "PGRST204", "42P01", "42703"].includes(error?.code))
      .map(({ table }) => table);
    if (schemaIssues.length) {
      return res.status(503).json({
        status: "error",
        database: "schema-not-ready",
        message: "Run backend/schema.sql in the Supabase SQL Editor.",
        schemaIssues,
      });
    }
    if (checks.some(({ error }) => error)) {
      return res.status(503).json({ status: "error", database: "disconnected" });
    }
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    next(error);
  }
});

app.get("/api/projects", async (_req, res, next) => {
  try {
    const [{ data: legacyProjects, error: projectError }, { data: galleryProjects, error: galleryError }] = await Promise.all([
      supabase.from("projects").select("*"),
      supabase.from("gallery").select("*").not("category", "is", null),
    ]);
    if (projectError) return next(projectError);
    if (galleryError) return next(galleryError);
    const projects = [
      ...legacyProjects.map((project) => mapProject(project, "legacy")),
      ...galleryProjects.map(mapGalleryProject),
    ];
    projects.sort((left, right) =>
      Number(right.featured) - Number(left.featured) ||
      Date.parse(right.createdAt) - Date.parse(left.createdAt),
    );
    res.json(projects);
  } catch (error) {
    next(error);
  }
});

app.get("/api/gallery", async (_req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("gallery")
      .select("*")
      .is("category", null)
      .order("created_at", { ascending: false });
    if (error) return next(error);
    res.json(data.map(mapGalleryItem));
  } catch (error) {
    next(error);
  }
});

app.post("/api/enquiries", enquiryLimiter, async (req, res, next) => {
  try {
    const { name, phone, email, service, location, message } = req.body ?? {};
    if (![name, phone, email, service, location, message].every((value) => typeof value === "string" && value.trim())) {
      return res.status(400).json({ message: "Please complete every field before sending your enquiry." });
    }
    if (name.trim().length > 100 || phone.trim().length > 30 || email.trim().length > 254 ||
      location.trim().length > 150 || message.trim().length > 3000) {
      return res.status(400).json({ message: "One or more fields exceed the allowed length." });
    }
    if (!emailPattern.test(email.trim())) return res.status(400).json({ message: "Please enter a valid email address." });
    if (!/^[+()\d\s.-]{7,30}$/.test(phone.trim())) return res.status(400).json({ message: "Please enter a valid phone number." });
    if (!allowedServices.includes(service)) return res.status(400).json({ message: "Please select a valid service." });

    const { error } = await supabase.from("enquiries").insert({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      service,
      location: location.trim(),
      message: message.trim(),
    });
    if (error) return next(error);
    res.status(201).json({ message: "Your enquiry has been received. Our team will be in touch soon." });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/login", adminLoginLimiter, async (req, res, next) => {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  const jwtSecret = process.env.JWT_SECRET;
  if (!configuredEmail || !passwordHash || !jwtSecret) {
    return res.status(503).json({ message: "Admin authentication is not configured on the server." });
  }

  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  try {
    const submittedEmail = email.trim().toLowerCase();
const passwordMatches = await bcrypt.compare(password, passwordHash);

console.log("Admin login diagnostic:", {
  emailMatches: submittedEmail === configuredEmail,
  passwordMatches,
  hashLength: passwordHash.length,
  hashPrefix: passwordHash.slice(0, 7),
});

if (submittedEmail !== configuredEmail || !passwordMatches) {
  return res.status(401).json({ message: "Invalid email or password." });
}
    const token = jwt.sign({}, jwtSecret, {
      algorithm: "HS256",
      subject: "admin",
      issuer: adminSessionIssuer,
      audience: adminSessionIssuer,
      expiresIn: "8h",
    });
    res.cookie(adminCookieName, token, adminCookieOptions);
    return res.json({ authenticated: true });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/session", requireAdmin, (_req, res) => {
  res.json({ authenticated: true });
});

app.post("/api/admin/logout", (_req, res) => {
  res.clearCookie(adminCookieName, adminCookieOptions);
  res.status(204).end();
});

app.get("/api/admin/enquiries", requireAdmin, async (req, res, next) => {
  try {
    const pageSize = 1000;
    const rows = [];
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await req.supabase
        .from("enquiries")
        .select("*")
        .order("created_at", { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) return next(error);
      rows.push(...data);
      if (data.length < pageSize) break;
    }
    res.json(rows.map(mapEnquiry));
  } catch (error) {
    next(error);
  }
});

app.patch("/api/admin/enquiries/:id", requireAdmin, async (req, res, next) => {
  try {
    if (!uuidPattern.test(req.params.id)) return res.status(400).json({ message: "Invalid enquiry id." });
    const { status } = req.body ?? {};
    if (!["Pending", "Contacted", "Completed"].includes(status)) {
      return res.status(400).json({ message: "Select a valid enquiry status." });
    }
    const { data, error } = await req.supabase
      .from("enquiries")
      .update({ status })
      .eq("id", req.params.id)
      .select("*")
      .maybeSingle();
    if (error) return next(error);
    if (!data) return res.status(404).json({ message: "Enquiry not found." });
    res.json(mapEnquiry(data));
  } catch (error) {
    next(error);
  }
});

app.delete("/api/admin/enquiries/:id", requireAdmin, async (req, res, next) => {
  try {
    if (!uuidPattern.test(req.params.id)) return res.status(400).json({ message: "Invalid enquiry id." });
    const { data, error } = await req.supabase
      .from("enquiries")
      .delete()
      .eq("id", req.params.id)
      .select("id")
      .maybeSingle();
    if (error) return next(error);
    if (!data) return res.status(404).json({ message: "Enquiry not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/gallery", requireAdmin, galleryUpload.single("media"), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: "Choose a JPG, PNG, WEBP, MP4 or WEBM file." });
  const mediaType = mediaTypes[req.file.mimetype];
  let uploadedFilename;
  let mediaStored = false;
  try {
    if (!hasValidSignature(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({ message: "The uploaded file does not match its selected media type." });
    }
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    if (!title || title.length > 120) {
      return res.status(400).json({ message: "Enter a gallery caption of 1 to 120 characters." });
    }
    uploadedFilename = `${randomUUID()}${mediaType.extension}`;
    const { error: uploadError } = await req.supabase.storage
      .from("gallery")
      .upload(uploadedFilename, req.file.buffer, {
        contentType: req.file.mimetype,
        cacheControl: "31536000",
        upsert: false,
      });
    if (uploadError) throw uploadError;
      mediaStored = true;
    const { data: publicUrl } = req.supabase.storage.from("gallery").getPublicUrl(uploadedFilename);
    const { data, error } = await req.supabase
      .from("gallery")
      .insert({
        title,
        filename: uploadedFilename,
        url: publicUrl.publicUrl,
        type: mediaType.type,
      })
      .select("*")
      .single();
    if (error) throw error;
    res.status(201).json(mapGalleryItem(data));
  } catch (error) {
    if (mediaStored) {
      const { error: cleanupError } = await req.supabase.storage.from("gallery").remove([uploadedFilename]);
      if (cleanupError) console.error("Could not clean up gallery media after an upload error.", cleanupError);
    }
    next(error);
  }
});

app.delete("/api/admin/gallery/:id", requireAdmin, async (req, res, next) => {
  try {
    if (!uuidPattern.test(req.params.id)) return res.status(400).json({ message: "Invalid gallery item id." });
    const { data: item, error } = await req.supabase
      .from("gallery")
      .delete()
      .eq("id", req.params.id)
      .is("category", null)
      .select("*")
      .maybeSingle();
    if (error) return next(error);
    if (!item) return res.status(404).json({ message: "Gallery item not found." });
    if (item.url.startsWith("/uploads/")) {
      try {
        await unlink(path.join(uploadDirectory, item.filename));
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    } else {
      const { error: storageError } = await req.supabase.storage.from("gallery").remove([item.filename]);
      if (storageError) throw storageError;
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/projects", requireAdmin, projectImageUpload.single("image"), async (req, res, next) => {
  let uploadedFilename;
  try {
    const project = parseProject(req.body, { requireImage: false });
    if (!project) return res.status(400).json({ message: "Please check the project details and try again." });
    if (!req.file) return res.status(400).json({ message: "Choose a JPG, PNG or WEBP project image." });
    const upload = await uploadProjectImage(req.supabase, req.file);
    uploadedFilename = upload.filename;
    const { data, error } = await req.supabase.from("gallery").insert({
      title: project.title,
      category: project.category,
      location: project.location,
      year: project.year,
      description: project.description,
      featured: project.featured,
      filename: upload.filename,
      url: upload.url,
      type: "image",
    }).select("*").single();
    if (error) {
      const { error: cleanupError } = await req.supabase.storage.from("gallery").remove([uploadedFilename]);
      if (cleanupError) console.error("Could not clean up project image after a database error.", cleanupError);
      return next(error);
    }
    uploadedFilename = undefined;
    res.status(201).json(mapGalleryProject(data));
  } catch (error) {
    if (uploadedFilename) {
      const { error: cleanupError } = await req.supabase.storage.from("gallery").remove([uploadedFilename]);
      if (cleanupError) console.error("Could not clean up project image after an upload error.", cleanupError);
    }
    next(error);
  }
});

app.patch("/api/admin/projects/:id", requireAdmin, projectImageUpload.single("image"), async (req, res, next) => {
  let uploadedFilename;
  try {
    const projectRef = parseProjectId(req.params.id);
    if (!projectRef) return res.status(400).json({ message: "Invalid project id." });
    const parsedProject = parseProject(req.body, { partial: true, requireImage: false });
    if (!parsedProject && !req.file) return res.status(400).json({ message: "Please check the project details and try again." });
    const project = parsedProject || {};
    if (projectRef.source === "gallery") {
      const { data: current, error: currentError } = await req.supabase
        .from("gallery")
        .select("filename")
        .eq("id", projectRef.id)
        .not("category", "is", null)
        .maybeSingle();
      if (currentError) return next(currentError);
      if (!current) return res.status(404).json({ message: "Project not found." });
      if (req.file) {
        const upload = await uploadProjectImage(req.supabase, req.file);
        uploadedFilename = upload.filename;
        project.filename = upload.filename;
        project.url = upload.url;
        project.type = "image";
      } else if (project.image) {
        project.url = project.image;
        delete project.image;
      }
      const { data, error } = await req.supabase
        .from("gallery")
        .update(project)
        .eq("id", projectRef.id)
        .not("category", "is", null)
        .select("*")
        .maybeSingle();
      if (error) {
        if (uploadedFilename) {
          const { error: cleanupError } = await req.supabase.storage.from("gallery").remove([uploadedFilename]);
          if (cleanupError) console.error("Could not clean up project image after a database error.", cleanupError);
        }
        return next(error);
      }
      if (!data) {
        if (uploadedFilename) {
          const { error: cleanupError } = await req.supabase.storage.from("gallery").remove([uploadedFilename]);
          if (cleanupError) console.error("Could not clean up project image after a missing-row update.", cleanupError);
        }
        return res.status(404).json({ message: "Project not found." });
      }
      if (uploadedFilename && current.filename) {
        try {
          await removeGalleryFile(req.supabase, current.filename);
        } catch (cleanupError) {
          console.error("Project updated but its previous image could not be removed.", cleanupError);
          return res.status(502).json({ message: "Project updated, but its previous image could not be removed." });
        }
      }
      uploadedFilename = undefined;
      return res.json(mapGalleryProject(data));
    }

    const { data: current, error: currentError } = await req.supabase
      .from("projects")
      .select("image_path")
      .eq("id", projectRef.id)
      .maybeSingle();
    if (currentError) return next(currentError);
    if (!current) return res.status(404).json({ message: "Project not found." });
    if (req.file) {
      const upload = await uploadProjectImage(req.supabase, req.file);
      uploadedFilename = upload.filename;
      project.image = upload.url;
      project.image_path = upload.filename;
    }
    const { data, error } = await req.supabase
      .from("projects")
      .update(project)
      .eq("id", projectRef.id)
      .select("*")
      .maybeSingle();
    if (error) {
      if (uploadedFilename) {
        const { error: cleanupError } = await req.supabase.storage.from("gallery").remove([uploadedFilename]);
        if (cleanupError) console.error("Could not clean up project image after a database error.", cleanupError);
      }
      return next(error);
    }
    if (!data) return res.status(404).json({ message: "Project not found." });
    if (uploadedFilename && current.image_path) {
      try {
        await removeGalleryFile(req.supabase, current.image_path);
      } catch (cleanupError) {
        console.error("Project updated but its previous image could not be removed.", cleanupError);
        return res.status(502).json({ message: "Project updated, but its previous image could not be removed." });
      }
    }
    uploadedFilename = undefined;
    res.json(mapProject(data, "legacy"));
  } catch (error) {
    if (uploadedFilename) {
      const { error: cleanupError } = await req.supabase.storage.from("gallery").remove([uploadedFilename]);
      if (cleanupError) console.error("Could not clean up project image after an update error.", cleanupError);
    }
    next(error);
  }
});

app.delete("/api/admin/projects/:id", requireAdmin, async (req, res, next) => {
  try {
    const projectRef = parseProjectId(req.params.id);
    if (!projectRef) return res.status(400).json({ message: "Invalid project id." });
    const table = projectRef.source === "gallery" ? "gallery" : "projects";
    let query = req.supabase.from(table).delete().eq("id", projectRef.id);
    if (projectRef.source === "gallery") query = query.not("category", "is", null).select("filename");
    else query = query.select("image_path");
    const { data: project, error } = await query.maybeSingle();
    if (error) return next(error);
    if (!project) return res.status(404).json({ message: "Project not found." });
    const filename = projectRef.source === "gallery" ? project.filename : project.image_path;
    if (filename) {
      try {
        await removeGalleryFile(req.supabase, filename);
      } catch (cleanupError) {
        console.error("Project deleted but its image could not be removed.", cleanupError);
        return res.status(502).json({ message: "Project deleted, but its stored image could not be removed." });
      }
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use("/uploads", express.static(uploadDirectory, { dotfiles: "deny", index: false }));

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "The selected file is too large. Maximum size is 50 MB."
      : "Only one image or video file can be uploaded at a time.";
    return res.status(400).json({ message });
  }
  if (error?.statusCode === 400) {
    return res.status(400).json({ message: error.message });
  }
  console.error(error);
  if (error?.code === "42501") {
    return res.status(503).json({
      message: "Supabase denied this operation because of Row Level Security. Apply backend/schema.sql in the Supabase SQL Editor.",
    });
  }
  if (["PGRST205", "PGRST204", "42P01", "42703"].includes(error?.code)) {
    return res.status(503).json({
      message: "The Supabase app tables are missing. Run backend/schema.sql in the Supabase SQL Editor.",
    });
  }
  if (error?.statusCode === "404" && error?.message?.includes("Bucket not found")) {
    return res.status(503).json({
      message: "Supabase gallery storage is not configured. Run the latest backend/schema.sql in the SQL Editor.",
    });
  }
  res.status(500).json({ message: "Something went wrong. Please try again shortly." });
});

await mkdir(uploadDirectory, { recursive: true });
app.listen(port, () => console.log(`SRC Builds API listening on port ${port}`));
