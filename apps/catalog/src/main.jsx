import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { installStaleChunkReload } from "@deera/shared/lib/appVersion";
import { AppUpdatePrompt } from "@deera/shared/components/AppVersion";
import "@deera/shared/styles/index.css";
import "./catalog-animations.css";
import App from "./App.jsx";

document.body.classList.add("theme-dark");

installStaleChunkReload();

const queryClient = createAppQueryClient();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <AppUpdatePrompt app="catalog" />
    </QueryClientProvider>
  </StrictMode>,
);
