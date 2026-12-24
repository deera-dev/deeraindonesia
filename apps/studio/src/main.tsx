import { installErrorReporting, reactRootErrorOptions } from "@deera/shared/lib/errorReporting";
import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

installErrorReporting("studio");

const queryClient = createAppQueryClient();

createRoot(document.getElementById("root")!, reactRootErrorOptions).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
