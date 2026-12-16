
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';
import './Login.css';

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          password
        }),
      });

      const res = await response.json();

      if (response.ok) {
        localStorage.setItem("token", res.token);
        localStorage.setItem("userId", res.userId);

        navigate("/accueil");
      } else {
        alert("❌ " + (res.error || "Identifiants incorrects."));
      }

    } catch (error) {
      console.error("Erreur de connexion :", error);
      alert("Erreur de connexion au serveur.");
    }
  };

  return (
    <div className="login-container">
      <div className="login-form">
        <h2>Bienvenue !</h2>

        <form onSubmit={handleLogin}>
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

          <button type="submit">
            Connexion
          </button>
        </form>

        <p>
          Vous n'avez pas de compte ?{' '}
          <button
            type="button"
            className="link-btn"
            onClick={() => navigate('/register')}
          >
            Créer un compte
          </button>
        </p>
      </div>
    </div>
  );
}

export default Login;
