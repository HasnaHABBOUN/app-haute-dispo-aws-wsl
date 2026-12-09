import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Recherche.css";

function Recherche() {
  const [nomRecherche, setNomRecherche] = useState("");
  const [fichiers, setFichiers] = useState([]);
  const [nouveauxFichiers, setNouveauxFichiers] = useState([]);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Quand on clique sur "Rechercher", on demande d'abord le mot de passe
  const handleClickRecherche = () => {
    if (!nomRecherche.trim()) {
      alert("Veuillez saisir un numéro de dossier.");
      return;
    }
    setShowPasswordPrompt(true);
  };

  // Fonction pour vérifier le mot de passe en backend
  const verifyPasswordAndSearch = async () => {
    if (!passwordInput) {
      alert("Veuillez saisir votre mot de passe.");
      return;
    }

    setLoading(true);
    const token = localStorage.getItem("token");

    try {
      // Appel à la route backend qui vérifie le mot de passe
      const verifyResponse = await fetch("http://localhost:5000/api/verify-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password: passwordInput }),
      });

      if (!verifyResponse.ok) {
        alert("Mot de passe incorrect !");
        setLoading(false);
        return;
      }

      // Mot de passe valide -> on effectue la recherche du dossier
      const nomSanitise = nomRecherche.toLowerCase().replace(/[^a-z0-9_-]/gi, "_");

      const response = await fetch(`http://localhost:5000/dossiers/${nomSanitise}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setFichiers(data.fichiers);
        setNouveauxFichiers([]);
      } else {
        setFichiers([]);
        alert("❌ Aucun dossier trouvé ou accès interdit.");
      }

      setShowPasswordPrompt(false);
      setPasswordInput("");
    } catch (error) {
      console.error("Erreur :", error);
      alert("Erreur de connexion au serveur.");
    } finally {
      setLoading(false);
    }
  };

  // Autres fonctions : handleAjoutFichiers, handleTypeChange, handleSupprimerFichier, handleVoirFichier, handleEnregistrerAjouts, handleLogout
  // Tu peux réutiliser celles que tu avais déjà sans modification, je les intègre ici pour clarté

  const handleAjoutFichiers = (e) => {
    const ajout = Array.from(e.target.files);
    const nouveaux = ajout.map((file) => ({
      nom_fichier: file.name,
      type_fichier: "",
    }));
    setFichiers((prev) => [...prev, ...nouveaux]);
    setNouveauxFichiers((prev) => [...prev, ...ajout]);
  };

  const handleTypeChange = (index, newType) => {
    const fichiersModifies = [...fichiers];
    fichiersModifies[index].type_fichier = newType;
    setFichiers(fichiersModifies);
  };

  const handleSupprimerFichier = async (index) => {
    const token = localStorage.getItem("token");
    const fichier = fichiers[index].nom_fichier;
    const nomSanitise = nomRecherche.toLowerCase().replace(/[^a-z0-9_-]/gi, "_");

    try {
      const response = await fetch(
        `http://localhost:5000/dossiers/${nomSanitise}/${encodeURIComponent(fichier)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.ok) {
        setFichiers(fichiers.filter((_, i) => i !== index));
        setNouveauxFichiers((prev) => prev.filter((file) => file.name !== fichier));
      } else {
        alert("❌ Échec de la suppression.");
      }
    } catch (error) {
      console.error("Erreur suppression :", error);
      alert("Erreur lors de la suppression.");
    }
  };

  const handleVoirFichier = (nomFichier) => {
    const userId = localStorage.getItem("userId");
    if (!userId) {
      alert("Utilisateur non authentifié");
      return;
    }

    const url = `http://localhost:5000/uploads/${userId}/${encodeURIComponent(nomFichier)}`;
    const extension = nomFichier.split(".").pop().toLowerCase();
    const fenetre = window.open("", "_blank");

    if (["pdf", "jpg", "jpeg", "png", "gif", "txt"].includes(extension)) {
      fenetre.location.href = url;
    } else {
      fenetre.document.write(
        `<p>Format de fichier non supporté pour l'affichage direct : ${extension}</p>`
      );
      fenetre.document.write(`<p><a href="${url}" download>Télécharger le fichier</a></p>`);
    }
  };

  const handleEnregistrerAjouts = async () => {
    if (nouveauxFichiers.length === 0) {
      alert("Aucun nouveau fichier à enregistrer.");
      return;
    }

    const token = localStorage.getItem("token");
    const nomSanitise = nomRecherche.toLowerCase().replace(/[^a-z0-9_-]/gi, "_");
    const formData = new FormData();
    formData.append("nomDossier", nomSanitise);

    nouveauxFichiers.forEach((file) => formData.append("fichiers", file));
    nouveauxFichiers.forEach((file) => {
      const index = fichiers.findIndex((f) => f.nom_fichier === file.name);
      formData.append("types", index !== -1 ? fichiers[index].type_fichier || "" : "");
    });

    try {
      const response = await fetch("http://localhost:5000/upload", {
        method: "POST",
        body: formData,
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        alert("✅ Nouveaux fichiers enregistrés !");
        setNouveauxFichiers([]);
        handleRecherche();
      } else {
        alert("❌ Échec de l'enregistrement.");
      }
    } catch (error) {
      console.error("Erreur upload :", error);
      alert("Erreur lors de l'envoi des fichiers.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    navigate("/Bienvenue");
  };

  // handleRecherche sert uniquement pour recharger la liste après ajout
  const handleRecherche = async () => {
    if (!nomRecherche.trim()) return;

    const token = localStorage.getItem("token");
    const nomSanitise = nomRecherche.toLowerCase().replace(/[^a-z0-9_-]/gi, "_");

    try {
      const response = await fetch(`http://localhost:5000/dossiers/${nomSanitise}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setFichiers(data.fichiers);
        setNouveauxFichiers([]);
      } else {
        setFichiers([]);
        alert("❌ Aucun dossier trouvé ou accès interdit.");
      }
    } catch (error) {
      console.error("Erreur lors de la recherche :", error);
      alert("Erreur de connexion au serveur.");
    }
  };

  return (
    <div className="recherche-container">
      <div className="recherche-box" style={{ position: "relative" }}>
        <button
          onClick={handleLogout}
          style={{
            position: "absolute",
            top: 15,
            right: 15,
            padding: "6px 12px",
            backgroundColor: "#2e2d2cff",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            fontWeight: "bold",
            zIndex: 1000,
          }}
        >
          Déconnexion
        </button>

        <h2>Recherche et modification</h2>

        <div className="search-bar">
          <input
            type="text"
            placeholder="Numéro du dossier"
            value={nomRecherche}
            onChange={(e) => setNomRecherche(e.target.value)}
          />
          <button onClick={handleClickRecherche} disabled={loading}>
            {loading ? "Vérification..." : "Rechercher"}
          </button>
        </div>

        {showPasswordPrompt && (
          <div
            style={{
              marginTop: 15,
              backgroundColor: "#333",
              padding: 20,
              borderRadius: 8,
              color: "white",
            }}
          >
            <p>Veuillez saisir votre mot de passe pour continuer :</p>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Mot de passe"
              style={{ padding: "8px", borderRadius: 4, border: "none", width: "100%" }}
            />
            <button
              onClick={verifyPasswordAndSearch}
              disabled={loading}
              style={{ marginTop: 10, padding: "8px 12px", cursor: "pointer" }}
            >
              Valider
            </button>
            <button
              onClick={() => {
                setShowPasswordPrompt(false);
                setPasswordInput("");
              }}
              style={{
                marginLeft: 10,
                marginTop: 10,
                padding: "8px 12px",
                cursor: "pointer",
                backgroundColor: "#555",
                color: "white",
                border: "none",
                borderRadius: 4,
              }}
            >
              Annuler
            </button>
          </div>
        )}

        {fichiers.length > 0 && (
          <>
            <h3>Fichiers trouvés :</h3>
            <ul className="fichier-liste">
              {fichiers.map((fichier, index) => {
                const estNouveau = nouveauxFichiers.some(
                  (nf) => nf.name === fichier.nom_fichier
                );

                return (
                  <li key={index}>
                    {estNouveau ? (
                      <>
                        <span>{fichier.nom_fichier}</span>
                        <input
                          type="text"
                          placeholder="Type du fichier"
                          value={fichier.type_fichier || ""}
                          onChange={(e) => handleTypeChange(index, e.target.value)}
                        />
                      </>
                    ) : (
                      <span>{fichier.type_fichier}</span>
                    )}

                    <div style={{ display: "inline-block", marginLeft: 8 }}>
                      <button
                        className="voir-btn"
                        onClick={() => handleVoirFichier(fichier.nom_fichier)}
                      >
                        📄 
                      </button>
                      <button
                        className="supprimer-btn"
                        onClick={() => handleSupprimerFichier(index)}
                        style={{ marginLeft: 4 }}
                      >
                        🗑️
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <input type="file" multiple onChange={handleAjoutFichiers} />

            {nouveauxFichiers.length > 0 && (
              <button className="enregistrer-btn" onClick={handleEnregistrerAjouts}>
                Enregistrer
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Recherche;
