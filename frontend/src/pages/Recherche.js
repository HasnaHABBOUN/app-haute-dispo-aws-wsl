
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Recherche.css";

// Utilisation de CloudFront en HTTPS
const API_BASE = "/api";

function Recherche() {
  const [nomRecherche, setNomRecherche] = useState("");
  const [fichiers, setFichiers] = useState([]);
  const [nouveauxFichiers, setNouveauxFichiers] = useState([]);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  // Récupération du token JWT
  const getToken = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Session expirée. Veuillez vous reconnecter.");
      navigate("/Bienvenue");
      return null;
    }

    return token;
  };

  // Headers d'authentification
  const getHeaders = (token) => ({
    Authorization: `Bearer ${token}`,
  });

  // Normalisation du numéro de dossier
  const getNomSanitise = () =>
    nomRecherche.trim().toLowerCase().replace(/[^a-z0-9_-]/gi, "_");

  // Gestion des erreurs d'authentification
  const handleUnauthorized = (status) => {
    if (status === 401 || status === 403) {
      alert("Session expirée ou accès refusé. Veuillez vous reconnecter.");

      localStorage.removeItem("token");
      localStorage.removeItem("userId");

      navigate("/Bienvenue");
      return true;
    }

    return false;
  };

  // Ouvrir la fenêtre de vérification du mot de passe
  const handleClickRecherche = () => {
    if (!nomRecherche.trim()) {
      alert("Veuillez saisir un numéro de dossier.");
      return;
    }

    setShowPasswordPrompt(true);
  };

  // Recherche du dossier
  const rechercherDossier = async (token) => {
    const nomSanitise = getNomSanitise();

    const url = `${API_BASE}/dossiers/${encodeURIComponent(nomSanitise)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: getHeaders(token),
    });

    if (handleUnauthorized(response.status)) {
      return false;
    }

    if (!response.ok) {
      const message = await response.text();
      throw new Error(
        `Erreur recherche HTTP ${response.status} : ${message}`
      );
    }

    const data = await response.json();

    setFichiers(Array.isArray(data.fichiers) ? data.fichiers : []);
    setNouveauxFichiers([]);

    return true;
  };

  // Vérification du mot de passe puis recherche
  const verifyPasswordAndSearch = async () => {
    if (!passwordInput.trim()) {
      alert("Veuillez saisir votre mot de passe.");
      return;
    }

    const token = getToken();
    if (!token) return;

    setLoading(true);

    try {
      // Étape 1 : Vérification du mot de passe
      const verifyResponse = await fetch(
        `${API_BASE}/verify-password`,
        {
          method: "POST",
          headers: {
            ...getHeaders(token),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            password: passwordInput,
          }),
        }
      );

      if (verifyResponse.status === 401) {
        alert("Mot de passe incorrect.");
        return;
      }

      if (handleUnauthorized(verifyResponse.status)) {
        return;
      }

      if (!verifyResponse.ok) {
        const message = await verifyResponse.text();
        throw new Error(
          `Erreur vérification HTTP ${verifyResponse.status} : ${message}`
        );
      }

      // Étape 2 : Recherche du dossier
      const success = await rechercherDossier(token);

      if (success) {
        setShowPasswordPrompt(false);
        setPasswordInput("");
      }
    } catch (error) {
      console.error("Erreur de recherche :", error);

      alert(
        `Impossible de contacter le serveur AWS.\nDétail : ${error.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  // Ajouter de nouveaux fichiers localement
  const handleAjoutFichiers = (e) => {
    const ajout = Array.from(e.target.files || []);

    if (ajout.length === 0) return;

    const nouveaux = ajout.map((file) => ({
      nom_fichier: file.name,
      type_fichier: "",
    }));

    setFichiers((prev) => [...prev, ...nouveaux]);
    setNouveauxFichiers((prev) => [...prev, ...ajout]);

    e.target.value = "";
  };

  // Modifier le type d'un fichier
  const handleTypeChange = (index, newType) => {
    setFichiers((prev) =>
      prev.map((fichier, i) =>
        i === index
          ? { ...fichier, type_fichier: newType }
          : fichier
      )
    );
  };

  // Supprimer un fichier
  const handleSupprimerFichier = async (index) => {
    const fichier = fichiers[index];
    if (!fichier || loading) return;

    const estNouveau = nouveauxFichiers.some(
      (file) => file.name === fichier.nom_fichier
    );

    // Suppression locale d'un nouveau fichier
    if (estNouveau) {
      setFichiers((prev) =>
        prev.filter((_, i) => i !== index)
      );

      setNouveauxFichiers((prev) =>
        prev.filter((file) => file.name !== fichier.nom_fichier)
      );

      return;
    }

    if (!window.confirm(`Supprimer ${fichier.nom_fichier} ?`)) {
      return;
    }

    const token = getToken();
    if (!token) return;

    const nomSanitise = getNomSanitise();

    try {
      const url =
        `${API_BASE}/dossiers/${encodeURIComponent(nomSanitise)}/` +
        `${encodeURIComponent(fichier.nom_fichier)}`;

      const response = await fetch(url, {
        method: "DELETE",
        headers: getHeaders(token),
      });

      if (handleUnauthorized(response.status)) return;

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Échec de la suppression.");
      }

      setFichiers((prev) =>
        prev.filter((_, i) => i !== index)
      );

      alert("Fichier supprimé avec succès !");
    } catch (error) {
      console.error("Erreur suppression :", error);
      alert(`Erreur lors de la suppression : ${error.message}`);
    }
  };

  // Afficher ou télécharger un fichier
  const handleVoirFichier = async (nomFichier) => {
    const token = getToken();
    if (!token) return;

    // Vérifier si le fichier est nouveau
    const estNouveau = nouveauxFichiers.some(
      (file) => file.name === nomFichier
    );

    if (estNouveau) {
      alert("Veuillez d'abord enregistrer ce nouveau fichier.");
      return;
    }

    const userId = localStorage.getItem("userId");

    if (!userId) {
      alert("Utilisateur non authentifié.");
      return;
    }

    const url =
      `${API_BASE}/uploads/${encodeURIComponent(userId)}/` +
      `${encodeURIComponent(nomFichier)}`;

    try {
      // Récupération avec le token JWT
      const response = await fetch(url, {
        method: "GET",
        headers: getHeaders(token),
      });

      if (handleUnauthorized(response.status)) return;

      if (!response.ok) {
        throw new Error("Impossible de récupérer le fichier.");
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const extension = nomFichier.split(".").pop().toLowerCase();

      const extensionsAffichables = [
        "pdf",
        "jpg",
        "jpeg",
        "png",
        "gif",
        "txt",
      ];

      if (extensionsAffichables.includes(extension)) {
        window.open(blobUrl, "_blank", "noopener,noreferrer");
      } else {
        const lien = document.createElement("a");
        lien.href = blobUrl;
        lien.download = nomFichier;
        document.body.appendChild(lien);
        lien.click();
        lien.remove();
      }

      // Libérer l'URL temporaire après utilisation
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
    } catch (error) {
      console.error("Erreur affichage fichier :", error);
      alert(`Erreur lors de l'ouverture du fichier : ${error.message}`);
    }
  };

  // Enregistrer les nouveaux fichiers
  const handleEnregistrerAjouts = async () => {
    if (nouveauxFichiers.length === 0 || loading) {
      return;
    }

    const token = getToken();
    if (!token) return;

    const nomSanitise = getNomSanitise();

    const formData = new FormData();
    formData.append("nomDossier", nomSanitise);

    nouveauxFichiers.forEach((file) => {
      formData.append("fichiers", file);

      const fichier = fichiers.find(
        (f) => f.nom_fichier === file.name
      );

      formData.append(
        "types",
        fichier ? fichier.type_fichier || "" : ""
      );
    });

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/upload`, {
        method: "POST",
        headers: getHeaders(token),
        body: formData,
      });

      if (handleUnauthorized(response.status)) return;

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          `Erreur upload HTTP ${response.status} : ${message}`
        );
      }

      alert("Nouveaux fichiers enregistrés avec succès !");

      await rechercherDossier(token);
    } catch (error) {
      console.error("Erreur upload :", error);

      alert(
        `Erreur lors de l'envoi des fichiers : ${error.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  // Déconnexion
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    navigate("/Bienvenue");
  };

  return (
    <div className="recherche-container">
      <div
        className="recherche-box"
        style={{ position: "relative" }}
      >
        <button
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

          <button
            onClick={handleClickRecherche}
            disabled={loading}
          >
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
            <p>
              Veuillez saisir votre mot de passe pour continuer :
            </p>

            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Mot de passe"
              autoComplete="current-password"
              style={{
                padding: 8,
                borderRadius: 4,
                border: "none",
                width: "100%",
                boxSizing: "border-box",
              }}
            />

            <button
              onClick={verifyPasswordAndSearch}
              disabled={loading}
              style={{
                marginTop: 10,
                padding: "8px 12px",
                cursor: "pointer",
              }}
            >
              {loading ? "Vérification..." : "Valider"}
            </button>

            <button
              onClick={() => {
                setShowPasswordPrompt(false);
                setPasswordInput("");
              }}
              disabled={loading}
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
                  (file) => file.name === fichier.nom_fichier
                );

                return (
                  <li key={`${fichier.nom_fichier}-${index}`}>
                    {estNouveau ? (
                      <>
                        <span>{fichier.nom_fichier}</span>

                        <input
                          type="text"
                          placeholder="Type du fichier"
                          value={fichier.type_fichier || ""}
                          onChange={(e) =>
                            handleTypeChange(index, e.target.value)
                          }
                        />
                      </>
                    ) : (
                      <span>
                        {fichier.type_fichier || fichier.nom_fichier}
                      </span>
                    )}

                    <div
                      style={{
                        display: "inline-block",
                        marginLeft: 8,
                      }}
                    >
                      <button
                        className="voir-btn"
                        onClick={() =>
                          handleVoirFichier(fichier.nom_fichier)
                        }
                        title="Voir ou télécharger"
                      >
                        📄
                      </button>

                      <button
                        className="supprimer-btn"
                        onClick={() =>
                          handleSupprimerFichier(index)
                        }
                        disabled={loading}
                        style={{ marginLeft: 4 }}
                        title="Supprimer"
                      >
                        🗑️
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <input
              type="file"
              multiple
              onChange={handleAjoutFichiers}
              disabled={loading}
            />

            {nouveauxFichiers.length > 0 && (
              <button
                className="enregistrer-btn"
                onClick={handleEnregistrerAjouts}
                disabled={loading}
              >
                {loading ? "Enregistrement..." : "Enregistrer"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Recherche;
