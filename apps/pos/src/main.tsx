import { installErrorReporting, reactRootErrorOptions } from "@deera/shared/lib/errorReporting";
import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/numeric-font.css";
import "@deera/shared/styles/index.css";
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
