import React from "react";
import ReactDOM from "react-dom/client";
import { GoogleOAuthProvider } from "@react-oauth/google";

import App from "./App.jsx";
import "./index.css";

const rawGoogleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
const isGoogleOAuthConfigured = Boolean(
  rawGoogleClientId && !rawGoogleClientId.includes("your_google_client_id")
);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {isGoogleOAuthConfigured ? (
      <GoogleOAuthProvider clientId={rawGoogleClientId}>
        <App googleOAuthConfigured={true} />
      </GoogleOAuthProvider>
    ) : (
      <App googleOAuthConfigured={false} />
    )}
  </React.StrictMode>
);
