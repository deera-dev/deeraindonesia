import { AppUpdatePrompt, TextKeyboardHost } from "@deera/shared/components/aurum";
import { installStaleChunkReload } from "@deera/shared/lib/appVersion";
import { installErrorReporting, reactRootErrorOptions } from "@deera/shared/lib/errorReporting";
import { installKeyboardInset } from "@deera/shared/lib/keyboardInset";
import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@deera/shared/features/theme/store";
import "@deera/shared/styles/aurum-tokens.css";
import "@deera/shared/styles/aurum-components.css";
import "./index.css";
import App from "./App";

installErrorReporting("studio");

installStaleChunkReload();

installKeyboardInset();

const queryClient = createAppQueryClient();

createRoot(document.getElementById("root")!, reactRootErrorOptions).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <AppUpdatePrompt app="studio" />
      <TextKeyboardHost />
    </QueryClientProvider>
  </StrictMode>,
);
