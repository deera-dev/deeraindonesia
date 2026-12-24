import { installErrorReporting, reactRootErrorOptions } from "@deera/shared/lib/errorReporting";
import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@deera/shared/styles/aurum-tokens.css";
import "@deera/shared/styles/aurum-components.css";
import "./index.css";
import App from "./App";

document.documentElement.classList.add("dark");

installErrorReporting("studio");

const queryClient = createAppQueryClient();

createRoot(document.getElementById("root")!, reactRootErrorOptions).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
