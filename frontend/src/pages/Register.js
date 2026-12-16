
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';
import './Login.css';

function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();

    const data = { username, email, password };

    try {
      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data),
      });

      const res = await response.json();

      if (response.ok) {
        alert("✅ Compte créé !");
        navigate("/login");
      } else {
        alert("❌ Erreur : " + (res.error || "Inscription impossible"));
      }

    } catch (error) {
      console.error("Erreur inscription :", error);
      alert("Erreur de connexion au serveur.");
    }
  };

  return (
    <div className="login-container">
      <div className="login-form">
        <h2>Créer un nouveau compte</h2>

        <form onSubmit={handleRegister}>
          <input
            type="text"
            placeholder="Nom d'utilisateur"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <input
            type="email"
            placeholder="Adresse e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Créer un compte</button>
        </form>

        <p>
          Vous avez déjà un compte ?{' '}
          <button
            type="button"
            className="link-btn"
            onClick={() => navigate('/login')}
          >
            Connexion
          </button>
        </p>
      </div>
    </div>
  );
}

export default Register;
