import express from "express";
import cors from "cors";
import session from "express-session";
import SQLiteStoreInit from "connect-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

import "./migrate.js";
import authRouter from "./routes/auth.js";
import memorialsRouter from "./routes/memorials.js";
import entriesRouter from "./routes/entries.js";
import memorialImagesRouter from "./routes/memorialImages.js";
import meRoutes from "./routes/me.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SQLiteStore = SQLiteStoreInit(session);

const app = express();

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 1) Exponera hela /public (detta räcker även för /images/**)
const PUBLIC_DIR = path.join(process.cwd(), "public");
app.use(express.static(PUBLIC_DIR, { maxAge: "7d" }));

// 2) Ta bort legacy-uploads om du inte har gamla filer kvar där
// app.use('/uploads', express.static(path.join(PUBLIC_DIR, 'uploads')));

app.use(session({
  name: "ilm.sid",
  secret: process.env.SESSION_SECRET || "dev-secret-change-me",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: false, maxAge: 1000 * 60 * 60 * 8 },
  store: new SQLiteStore({ db: "sessions.sqlite", dir: path.join(__dirname, "..", "data") })
}));

// API-rutter
app.use("/api/me", meRoutes);
app.use("/api/auth", authRouter);
app.use("/api/memorials", memorialsRouter); // /, /mine, /slug/:slug, CRUD
app.use("/api/memorials", entriesRouter);   // /:id/entries
app.use("/api/memorials", memorialImagesRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running http://localhost:${PORT}`));
