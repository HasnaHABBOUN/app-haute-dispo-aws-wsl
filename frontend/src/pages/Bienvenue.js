import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Bienvenue.css';
import logo from '../images/logo1.png'; // Assure-toi d'avoir un logo ici

function Bienvenue() {
  const navigate = useNavigate();

  return (
    <div className="bienvenue-container">
      <div className="bienvenue-box">
        <h1>Programme de gestion des documents scannés </h1>
        <img src={logo} alt="Logo" className="logo" />
        <button onClick={() => navigate('/login')}>Connexion</button>
      </div>
    </div>
  );
}

export default Bienvenue;
