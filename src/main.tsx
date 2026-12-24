import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import FinanceProvider from "./context/FinanceProvider.tsx";
import { syncDocumentLanguage } from "./i18n/documentLanguage";
import "./index.css";
import { applySavedTheme } from "./utils/theme";

applySavedTheme();
syncDocumentLanguage();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <FinanceProvider>
        <App />
      </FinanceProvider>
    </BrowserRouter>
  </StrictMode>,
);
