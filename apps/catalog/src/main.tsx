import { AppUpdatePrompt } from "@deera/shared/components/aurum";
import { installStaleChunkReload } from "@deera/shared/lib/appVersion";
import { installErrorReporting, reactRootErrorOptions } from "@deera/shared/lib/errorReporting";
import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@deera/shared/styles/index.css";
import "@deera/shared/styles/aurum-tokens.css";
import "@deera/shared/styles/aurum-components.css";
import "./catalog-animations.css";
import App from "./App";

// Catalog has no light/dark toggle - it's always dark, so it always
// carries the shared dark class (html.dark reads the dark token set in
// both packages/shared/styles/index.css and aurum-tokens.css).
document.documentElement.classList.add("dark");

installErrorReporting("catalog");

installStaleChunkReload();

const queryClient = createAppQueryClient();

createRoot(document.getElementById("root")!, reactRootErrorOptions).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <AppUpdatePrompt app="catalog" />
    </QueryClientProvider>
  </StrictMode>,
);
