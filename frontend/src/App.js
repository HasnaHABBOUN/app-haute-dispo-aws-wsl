import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Bienvenue from "./pages/Bienvenue";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Accueil from "./pages/Accueil";
import Enregistrer from "./pages/Enregistrer";
import Recherche from "./pages/Recherche";
import PrivateRoute from "./PrivateRoute"; // ✅ import

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Bienvenue />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* 🔒 Routes protégées */}
        <Route
          path="/accueil"
          element={
            <PrivateRoute>
              <Accueil />
            </PrivateRoute>
          }
        />
        <Route
          path="/enregistrer"
          element={
            <PrivateRoute>
              <Enregistrer />
            </PrivateRoute>
          }
        />
        <Route
          path="/recherche"
          element={
            <PrivateRoute>
              <Recherche />
            </PrivateRoute>
            
          }
        />
        <Route path="/bienvenue" element={<Bienvenue />} /> 
      </Routes>
    </Router>
  );
}

export default App;
