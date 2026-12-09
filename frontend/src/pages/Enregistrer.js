import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Enregistrer.css";

function Enregistrer() {
  const [nomDossier, setNomDossier] = useState('');
  const [fichiers, setFichiers] = useState([]);
  const [typesFichiers, setTypesFichiers] = useState([]);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const nouveauxFichiers = Array.from(e.target.files);
    setFichiers((prev) => [...prev, ...nouveauxFichiers]);
    setTypesFichiers((prev) => [...prev, ...nouveauxFichiers.map(() => '')]);
  };

  const handleTypeChange = (index, value) => {
    const newTypes = [...typesFichiers];
    newTypes[index] = value;
    setTypesFichiers(newTypes);
  };

  const handleSupprimerFichier = (index) => {
    const newFichiers = [...fichiers];
    const newTypes = [...typesFichiers];
    newFichiers.splice(index, 1);
    newTypes.splice(index, 1);
    setFichiers(newFichiers);
    setTypesFichiers(newTypes);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!nomDossier) {
      alert("Veuillez saisir le nom du dossier");
      return;
    }

    if (fichiers.length === 0) {
      alert("Veuillez sélectionner au moins un fichier");
      return;
    }

    const formData = new FormData();
    formData.append('nomDossier', nomDossier);

    fichiers.forEach((file, index) => {
      formData.append('fichiers', file);
      formData.append('types', typesFichiers[index] || '');
    });

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Token manquant. Veuillez vous reconnecter.");
        navigate("/login");
        return;
      }

      const response = await fetch('http://localhost:5000/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        alert(`Dossier "${nomDossier}" enregistré avec succès !`);
        setNomDossier('');
        setFichiers([]);
        setTypesFichiers([]);
      } else {
        alert("Erreur lors de l'enregistrement : " + (data.error || "Erreur serveur"));
      }
    } catch (error) {
      alert("Erreur réseau : " + error.message);
    }
  };

  const handleVoirFichier = (file) => {
    const url = URL.createObjectURL(file);
    window.open(url, '_blank');
  };

  // Déconnexion
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/Bienvenue");
  };

  return (
    <div className="enregistrer-container">
      <div className="enregistrer-box" style={{ position: "relative" }}>
        {/* Bouton déconnexion en haut à droite */}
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
            required
          />

          {fichiers.length > 0 && (
            <div className="fichiers-liste">
              <ul>
                {fichiers.map((file, index) => (
                  <li key={index}>
                    <div className="ligne-fichier">
                      <span className="nom-fichier">{file.name}</span>
                      <input
                        type="text"
                        placeholder="Type du fichier"
                        value={typesFichiers[index] || ''}
                        onChange={(e) => handleTypeChange(index, e.target.value)}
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

          <button type="submit">Enregistrer</button>
        </form>
      </div>
    </div>
  );
}

export default Enregistrer;
