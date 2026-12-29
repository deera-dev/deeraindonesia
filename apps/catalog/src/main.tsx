import { AppUpdatePrompt } from "@deera/shared/components/aurum";
import { installStaleChunkReload } from "@deera/shared/lib/appVersion";
import { installErrorReporting, reactRootErrorOptions } from "@deera/shared/lib/errorReporting";
import { installKeyboardInset } from "@deera/shared/lib/keyboardInset";
import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@deera/shared/styles/index.css";
import "@deera/shared/styles/aurum-tokens.css";
import "@deera/shared/styles/aurum-components.css";
import "./catalog-animations.css";
import App from "./App";

document.documentElement.classList.add("dark");

installErrorReporting("catalog");

installStaleChunkReload();

installKeyboardInset();

const queryClient = createAppQueryClient();

createRoot(document.getElementById("root")!, reactRootErrorOptions).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <AppUpdatePrompt app="catalog" />
    </QueryClientProvider>
  </StrictMode>,
);
