
import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Accueil.css';

function Accueil() {
  const navigate = useNavigate();

  const handleCreate = () => {
    navigate('/enregistrer');
  };

  const handleSearch = () => {
    navigate('/recherche');
  };

  return (
    <div className="accueil-container">
      <div className="accueil-box">

        <h2>Gestion des dossiers</h2>

        <button type="button" onClick={handleCreate}>
          Créer un dossier
        </button>

        <button type="button" onClick={handleSearch}>
          Recherche et modification
        </button>

      </div>
    </div>
  );
}

export default Accueil;
