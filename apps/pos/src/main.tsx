import { installErrorReporting, reactRootErrorOptions } from "@deera/shared/lib/errorReporting";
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
import "./styles/numeric-font.css";
import "@deera/shared/styles/index.css";
import "@deera/shared/styles/aurum-tokens.css";
import "@deera/shared/styles/aurum-components.css";
import "@deera/shared/styles/rounded.css";
import App from "./App";

installErrorReporting("pos");

const queryClient = createAppQueryClient();

document.body.classList.add("theme-light");

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

createRoot(document.getElementById("root") as HTMLElement, reactRootErrorOptions).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
