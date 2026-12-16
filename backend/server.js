require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const db = require("./db");

const SECRET_KEY = process.env.JWT_SECRET;
if (!SECRET_KEY) {
  console.error("❌ JWT_SECRET manquant (voir .env.example)");
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
// En production : /uploads = disque EFS partagé entre toutes les instances
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, "uploads"));
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json());

// Health check de l'ALB (doit répondre 200 sans authentification)
app.get("/health", (req, res) => res.status(200).send("OK"));

// CloudFront ne transmet que /api/* à l'ALB : toutes les routes sont donc sous /api
const api = express.Router();
api.get("/health", (req, res) => res.status(200).send("OK"));
api.use("/uploads", express.static(UPLOAD_DIR));

const cleanDossier = (nom) => String(nom).toLowerCase().replace(/[^a-z0-9_-]/g, "_");

// Middleware d'authentification JWT
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "Token manquant" });

  const token = authHeader.split(" ")[1];
  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ error: "Token invalide" });
    req.user = user;
    next();
  });
};

// ---------- Inscription ----------
api.post("/register", async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password)
    return res.status(400).json({ error: "Champs requis" });

  try {
    const hash = await bcrypt.hash(password, 10);
    db.query(
      "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
      [username, email, hash],
      (err) => {
        if (err) {
          if (err.code === "ER_DUP_ENTRY")
            return res.status(400).json({ error: "Email ou nom d'utilisateur déjà utilisé" });
          console.error(err);
          return res.status(500).json({ error: "Erreur serveur" });
        }
        res.status(201).json({ message: "✅ Utilisateur enregistré" });
      }
    );
  } catch {
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ---------- Connexion ----------
api.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Champs requis" });

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) return res.status(500).json({ error: "Erreur serveur" });
    if (results.length === 0)
      return res.status(401).json({ error: "Utilisateur non trouvé" });

    const user = results[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: "Mot de passe incorrect" });

    const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, { expiresIn: "1d" });
    res.json({ token, userId: user.id, username: user.username });
  });
});

// ---------- Vérification du mot de passe (avant accès à la recherche) ----------
api.post("/verify-password", authenticate, (req, res) => {
  const { password } = req.body;
  if (!password) return res.status(400).json({ error: "Mot de passe requis" });

  db.query("SELECT password FROM users WHERE id = ?", [req.user.id], async (err, results) => {
    if (err) return res.status(500).json({ error: "Erreur serveur" });
    if (results.length === 0) return res.status(404).json({ error: "Utilisateur non trouvé" });

    const valid = await bcrypt.compare(password, results[0].password);
    if (!valid) return res.status(401).json({ error: "Mot de passe incorrect" });

    res.json({ message: "✅ Mot de passe vérifié" });
  });
});

// ---------- Upload ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(UPLOAD_DIR, String(req.user.id));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  // basename : empêche les noms du type ../../etc/passwd
  filename: (req, file, cb) => cb(null, path.basename(file.originalname)),
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

api.post(
  "/upload",
  authenticate,
  (req, res, next) => {
    upload.array("fichiers")(req, res, (err) => {
      if (err) {
        const msg = err.code === "LIMIT_FILE_SIZE" ? "Fichier trop volumineux (max 50 Mo)" : "Erreur lors de l'upload";
        return res.status(400).json({ error: msg });
      }
      next();
    });
  },
  (req, res) => {
    const nomDossier = req.body.nomDossier;
    const files = req.files || [];
    if (!nomDossier || files.length === 0)
      return res.status(400).json({ error: "Données manquantes" });

    const safeNomDossier = cleanDossier(nomDossier);
    const types = [].concat(req.body.types || []);

    const fichiers = files.map((f, i) => [f.filename, safeNomDossier, req.user.id, types[i] || ""]);

    db.query(
      "INSERT INTO fichiers (nom_fichier, nom_dossier, user_id, type_fichier) VALUES ?",
      [fichiers],
      (err) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ error: "Erreur lors de l'insertion" });
        }
        res.json({ message: "✅ Fichiers enregistrés" });
      }
    );
  }
);

// ---------- Liste des fichiers d'un dossier ----------
api.get("/dossiers/:nom", authenticate, (req, res) => {
  db.query(
    "SELECT nom_fichier, type_fichier FROM fichiers WHERE nom_dossier = ? AND user_id = ?",
    [cleanDossier(req.params.nom), req.user.id],
    (err, results) => {
      if (err) return res.status(500).json({ error: "Erreur serveur" });
      res.json({ fichiers: results });
    }
  );
});

// ---------- Suppression d'un fichier ----------
api.delete("/dossiers/:nom/:fichier", authenticate, (req, res) => {
  const nom = cleanDossier(req.params.nom);
  const fichier = path.basename(req.params.fichier);

  db.query(
    "DELETE FROM fichiers WHERE nom_fichier = ? AND nom_dossier = ? AND user_id = ?",
    [fichier, nom, req.user.id],
    (err) => {
      if (err) return res.status(500).json({ error: "Erreur lors de la suppression" });

      // On ne supprime le fichier du disque que s'il n'est plus utilisé dans un autre dossier
      db.query(
        "SELECT COUNT(*) AS n FROM fichiers WHERE nom_fichier = ? AND user_id = ?",
        [fichier, req.user.id],
        (err2, rows) => {
          if (!err2 && rows[0].n === 0) {
            fs.unlink(path.join(UPLOAD_DIR, String(req.user.id), fichier), () => {});
          }
          res.json({ message: "✅ Fichier supprimé" });
        }
      );
    }
  );
});

app.use("/api", api);

// Démarrage : on attend que la base soit prête (l'ALB attend /health)
db.ready.then(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  });
});