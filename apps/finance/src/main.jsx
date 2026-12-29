import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { createAppQueryClient } from "@deera/shared/lib/queryClient";
import { installStaleChunkReload } from "@deera/shared/lib/appVersion";
import { installNumberWheelGuard } from "@deera/shared/lib/numberWheelGuard";
import { AppUpdatePrompt } from "@deera/shared/components/AppVersion";
import "./styles/numeric-font.css";
import "@deera/shared/styles/index.css";
import "@deera/shared/styles/rounded.css";
import App from "./App.jsx";

installStaleChunkReload();
installNumberWheelGuard();

const queryClient = createAppQueryClient();

document.body.classList.add("theme-light");

document.addEventListener(
  "input",
  (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || el.type !== "text") return;
    const upper = el.value.toUpperCase();
    if (upper === el.value) return;
    const pos = el.selectionStart;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, upper);
    try { el.setSelectionRange(pos, pos); } catch (_) { }
  },
  true,
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <AppUpdatePrompt app="finance" />
    </QueryClientProvider>
  </StrictMode>,
);
