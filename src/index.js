import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./styles.css";
import App from "./App";
import { UpdateNotice } from "./components/UpdateNotice";
import { startPwa } from "./lib/pwa";

startPwa();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <UpdateNotice />
    <App />
  </StrictMode>
);
