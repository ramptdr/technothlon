import React from "react";
import { createRoot } from "react-dom/client";
import ExperienceTechnothlon from "./components/pages/ExperienceTechnothlon.jsx";
import "./components/design/technothlon-theme.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ExperienceTechnothlon />
  </React.StrictMode>
);
