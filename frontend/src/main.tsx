import React from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "react-hot-toast";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 2600,
        style: {
          borderRadius: "8px",
          border: "1px solid rgba(15, 23, 42, 0.12)",
          color: "#111827",
          fontWeight: 700,
        },
      }}
    />
  </React.StrictMode>,
);

