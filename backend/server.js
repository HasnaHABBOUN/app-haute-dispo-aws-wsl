const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const db = require("./db");

const app = express();
const SECRET_KEY = "votre_clé_secrète"; // Mettre en .env en production

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Middleware d'authentification JWT
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader)
    return res.status(401).json({ error: "Token manquant" });

  const token = authHeader.split(" ")[1];
  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err)
      return res.status(403).json({ error: "Token invalide" });
    req.user = user;
    next();
  });
};

// Route d'enregistrement d'utilisateur
app.post("/register", async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password)
    return res.status(400).json({ error: "Champs requis" });

  try {
    const hash = await bcrypt.hash(password, 10);
    db.query(
      "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
      [username, email, hash],
      (err) => {
        if (err) return res.status(400).json({ error: "Email déjà utilisé" });
        res.status(201).json({ message: "✅ Utilisateur enregistré" });
      }
    );
  } catch {
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Route login
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) return res.status(500).json({ error: "Erreur serveur" });
    if (results.length === 0)
      return res.status(401).json({ error: "Utilisateur non trouvé" });

    const user = results[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid)
      return res.status(401).json({ error: "Mot de passe incorrect" });

    const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, { expiresIn: "1d" });
    res.json({ token, userId: user.id, username: user.username });
  });
});

// Route pour vérifier le mot de passe (avant accès à la recherche)
// Le frontend envoie : { password: "xxx" } avec token JWT dans header Authorization
app.post("/api/verify-password", authenticate, (req, res) => {
  const userId = req.user.id;
  const { password } = req.body;

  if (!password)
    return res.status(400).json({ error: "Mot de passe requis" });

  db.query("SELECT password FROM users WHERE id = ?", [userId], async (err, results) => {
    if (err) return res.status(500).json({ error: "Erreur serveur" });
    if (results.length === 0)
      return res.status(404).json({ error: "Utilisateur non trouvé" });

    const hash = results[0].password;
    const valid = await bcrypt.compare(password, hash);
    if (!valid) return res.status(401).json({ error: "Mot de passe incorrect" });

    res.json({ message: "✅ Mot de passe vérifié" });
  });
});

// Configuration multer pour upload fichiers dans dossier user
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userId = req.user.id;
    const dir = path.join(__dirname, "uploads", String(userId));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  },
});
const upload = multer({ storage });

// Route upload fichiers (auth obligatoire)
app.post("/upload", authenticate, upload.array("fichiers"), (req, res) => {
  const nomDossier = req.body.nomDossier;
  if (!nomDossier || req.files.length === 0) {
    return res.status(400).json({ error: "Données manquantes" });
  }

  const safeNomDossier = nomDossier.toLowerCase().replace(/[^a-z0-9_-]/g, "_");

  const types = Array.isArray(req.body.types) ? req.body.types : [req.body.types];

  const fichiers = req.files.map((f, index) => [
    f.originalname,
    safeNomDossier,
    req.user.id,
    types[index] || ''
  ]);

  db.query(
    "INSERT INTO fichiers (nom_fichier, nom_dossier, user_id, type_fichier) VALUES ?",
    [fichiers],
    (err) => {
      if (err) return res.status(500).json({ error: "Erreur lors de l'insertion" });
      res.json({ message: "✅ Fichiers enregistrés" });
    }
  );
});

// Route récupérer fichiers d'un dossier pour l'utilisateur connecté
app.get("/dossiers/:nom", authenticate, (req, res) => {
  const nom = req.params.nom.toLowerCase().replace(/[^a-z0-9_-]/g, "_");
  db.query(
    "SELECT nom_fichier, type_fichier FROM fichiers WHERE nom_dossier = ? AND user_id = ?",
    [nom, req.user.id],
    (err, results) => {
      if (err) return res.status(500).json({ error: "Erreur serveur" });
      res.json({ fichiers: results });
    }
  );
});

// Route suppression fichier
app.delete("/dossiers/:nom/:fichier", authenticate, (req, res) => {
  const nom = req.params.nom.toLowerCase().replace(/[^a-z0-9_-]/g, "_");
  const fichier = req.params.fichier;
  const chemin = path.join(__dirname, "uploads", String(req.user.id), fichier);

  if (fs.existsSync(chemin)) fs.unlinkSync(chemin);

  db.query(
    "DELETE FROM fichiers WHERE nom_fichier = ? AND nom_dossier = ? AND user_id = ?",
    [fichier, nom, req.user.id],
    (err) => {
      if (err) return res.status(500).json({ error: "Erreur lors de la suppression" });
      res.json({ message: "✅ Fichier supprimé" });
    }
  );
});

const PORT = 5000;
app.get("/health", (req, res) => res.status(200).send("OK"));

app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
});
