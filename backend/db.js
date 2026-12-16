require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2");
const mysqlPromise = require("mysql2/promise");

const config = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
};
const DB_NAME = process.env.DB_NAME || "gestion_fichiers";

// Pool de connexions (se reconnecte automatiquement, contrairement a createConnection)
const pool = mysql.createPool({
  ...config,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: "utf8mb4_unicode_ci",
});

// Lit schema.sql et le decoupe en requetes separees
function loadStatements() {
  const sql = fs
    .readFileSync(path.join(__dirname, "schema.sql"), "utf8")
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");
  return sql.split(";").map((s) => s.trim()).filter(Boolean);
}

// Cree la base + les tables si elles n'existent pas (avec nouvelles tentatives :
// RDS peut mettre un moment a etre joignable au demarrage de l'instance)
async function initDb(retries = 30) {
  const statements = loadStatements();
  for (let i = 1; i <= retries; i++) {
    let conn;
    try {
      conn = await mysqlPromise.createConnection(config);
      await conn.query(
        `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4`
      );
      await conn.query(`USE \`${DB_NAME}\``);
      for (const stmt of statements) await conn.query(stmt);
      console.log("✅ Connexion MySQL OK, tables prêtes");
      return;
    } catch (err) {
      console.error(`⏳ MySQL indisponible (${i}/${retries}) : ${err.code || err.message}`);
      await new Promise((r) => setTimeout(r, 5000));
    } finally {
      if (conn) await conn.end().catch(() => {});
    }
  }
  console.error("❌ Impossible d'initialiser la base de données");
  process.exit(1);
}

module.exports = pool;
module.exports.ready = initDb();