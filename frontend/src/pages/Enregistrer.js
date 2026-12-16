
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL } from "../config";
import "./Enregistrer.css";

function Enregistrer() {
  const [nomDossier, setNomDossier] = useState("");
  const [fichiers, setFichiers] = useState([]);
  const [typesFichiers, setTypesFichiers] = useState([]);
  const [chargement, setChargement] = useState(false);

  const navigate = useNavigate();

  // Ajouter plusieurs fichiers
  const handleFileChange = (e) => {
    const nouveauxFichiers = Array.from(e.target.files);

    setFichiers((prev) => [...prev, ...nouveauxFichiers]);
    setTypesFichiers((prev) => [
      ...prev,
      ...nouveauxFichiers.map(() => "")
    ]);

    // Permet de sélectionner à nouveau le même fichier
    e.target.value = "";
  };

  // Modifier le type d'un fichier
  const handleTypeChange = (index, value) => {
    setTypesFichiers((prev) =>
      prev.map((type, i) => (i === index ? value : type))
    );
  };

  // Supprimer un fichier
  const handleSupprimerFichier = (index) => {
    setFichiers((prev) => prev.filter((_, i) => i !== index));
    setTypesFichiers((prev) => prev.filter((_, i) => i !== index));
  };

  // Enregistrer le dossier
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!nomDossier.trim()) {
      alert("Veuillez saisir le numéro du dossier.");
      return;
    }

    if (fichiers.length === 0) {
      alert("Veuillez sélectionner au moins un fichier.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      alert("Session expirée. Veuillez vous reconnecter.");
      navigate("/login");
      return;
    }

    const formData = new FormData();

    formData.append("nomDossier", nomDossier.trim());

    fichiers.forEach((file, index) => {
      formData.append("fichiers", file);
      formData.append("types", typesFichiers[index] || "");
    });

    try {
      setChargement(true);

      const response = await fetch(`${API_URL}/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          alert("Votre session a expiré. Veuillez vous reconnecter.");
          navigate("/login");
          return;
        }

        throw new Error(data.error || "Erreur lors de l'enregistrement.");
      }

      alert(`Dossier "${nomDossier}" enregistré avec succès !`);

      setNomDossier("");
      setFichiers([]);
      setTypesFichiers([]);

    } catch (error) {
      console.error("Erreur enregistrement :", error);
      alert("Erreur de connexion au serveur : " + error.message);

    } finally {
      setChargement(false);
    }
  };

  // Visualiser un fichier
  const handleVoirFichier = (file) => {
    const url = URL.createObjectURL(file);
    const nouvelleFenetre = window.open(url, "_blank");

    if (!nouvelleFenetre) {
      URL.revokeObjectURL(url);
      alert("Veuillez autoriser les fenêtres pop-up pour visualiser le fichier.");
      return;
    }

    nouvelleFenetre.addEventListener("beforeunload", () => {
      URL.revokeObjectURL(url);
    });
  };

  // Déconnexion
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/Bienvenue");
  };

  return (
    <div className="enregistrer-container">
      <div
        className="enregistrer-box"
        style={{ position: "relative" }}
      >
        <button
          type="button"
          onClick={handleLogout}
          style={{
            position: "absolute",
            top: 15,
            right: 15,
            padding: "6px 12px",
            backgroundColor: "#2e2d2c",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            fontWeight: "bold",
            zIndex: 1000
          }}
        >
          Déconnexion
        </button>

        <h2>Créer un dossier</h2>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Numéro du dossier"
            value={nomDossier}
            onChange={(e) => setNomDossier(e.target.value)}
            required
          />

          <input
            type="file"
            multiple
            onChange={handleFileChange}
          />

          {fichiers.length > 0 && (
            <div className="fichiers-liste">
              <ul>
                {fichiers.map((file, index) => (
                  <li key={`${file.name}-${index}`}>
                    <div className="ligne-fichier">
                      <span className="nom-fichier">
                        {file.name}
                      </span>

                      <input
                        type="text"
                        placeholder="Type du fichier"
                        value={typesFichiers[index] || ""}
                        onChange={(e) =>
                          handleTypeChange(index, e.target.value)
                        }
                        className="input-type"
                      />

                      <button
                        type="button"
                        className="voir-btn"
                        onClick={() => handleVoirFichier(file)}
                      >
                        📄
                      </button>

                      <button
                        type="button"
                        className="supprimer-btn"
                        onClick={() => handleSupprimerFichier(index)}
                      >
                        🗑️
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button type="submit" disabled={chargement}>
            {chargement ? "Enregistrement..." : "Enregistrer"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Enregistrer;
