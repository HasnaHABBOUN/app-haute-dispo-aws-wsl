import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Accueil.css';

function Accueil() {
  const navigate = useNavigate();

  return (
    <div className="accueil-container">
      <div className="accueil-box">
        
        <button onClick={() => navigate('/enregistrer')}>  Créer un dossier</button>
        <br /><br />
        <button onClick={() => navigate('/recherche')}>   Recherche et modification</button>
      </div>
    </div>
  );
}

export default Accueil;
