import { AppUpdatePrompt, TextKeyboardHost } from "@deera/shared/components/aurum";
import { installStaleChunkReload } from "@deera/shared/lib/appVersion";
import { installErrorReporting, reactRootErrorOptions } from "@deera/shared/lib/errorReporting";
import { installKeyboardInset } from "@deera/shared/lib/keyboardInset";
import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/fraunces/latin-400.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/fraunces/latin-500-italic.css";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/latin-500.css";
import "@fontsource/manrope/latin-600.css";
import "@fontsource/manrope/latin-700.css";
import "@deera/shared/styles/index.css";
import "@deera/shared/styles/aurum-tokens.css";
import "@deera/shared/styles/aurum-components.css";
import "@deera/shared/styles/rounded.css";
import App from "./App";
import { useKasirDraftStore } from "./features/kasir/store";

installErrorReporting("pos");

installStaleChunkReload();

installKeyboardInset();

const kasirBusy = () => useKasirDraftStore.getState().cart.length > 0;

const queryClient = createAppQueryClient();

document.body.classList.add("bg-aurum-bg", "text-aurum-text", "font-body");

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

createRoot(document.getElementById("root") as HTMLElement, reactRootErrorOptions).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <AppUpdatePrompt app="pos" holdWhile={kasirBusy} />
      <TextKeyboardHost />
    </QueryClientProvider>
  </StrictMode>,
);
