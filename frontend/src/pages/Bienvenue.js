
import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Bienvenue.css';
import logo from '../images/logo1.png';

function Bienvenue() {
  const navigate = useNavigate();

  const handleLogin = () => {
    navigate('/login');
  };

  return (
    <div className="bienvenue-container">
      <div className="bienvenue-box">

        <h1>
          Programme de gestion des documents scannés
        </h1>

        <img
          src={logo}
          alt="Logo de l'application"
          className="logo"
        />

        <button type="button" onClick={handleLogin}>
          Connexion
        </button>

      </div>
    </div>
  );
}

export default Bienvenue;
