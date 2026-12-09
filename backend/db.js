const mysql = require("mysql2");

const db = mysql.createConnection({
  host: 'localhost',    // ou '127.0.0.1'
  user: "root",
  password: "sqlroot2024",
  database: "gestion_fichiers",
  port: 3306 ,
  socketPath: null         // <-- bien mettre 3306
});
console.log("Port:", db.config.port);

db.connect((err) => {
  if (err) {
    console.error("❌ Erreur de connexion à MySQL :", err);
    return;
  }
  console.log("✅ Connexion à la base de données MySQL réussie !");
});

module.exports = db;
