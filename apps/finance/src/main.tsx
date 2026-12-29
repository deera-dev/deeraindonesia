import { AppUpdatePrompt, TextKeyboardHost } from "@deera/shared/components/aurum";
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
import "@deera/shared/styles/rounded.css";
import App from "./App";

installErrorReporting("finance");

installStaleChunkReload();

installKeyboardInset();

const queryClient = createAppQueryClient();

document.body.classList.add("bg-aurum-bg", "text-aurum-text", "font-body");

document.addEventListener(
  "input",
  (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || el.type !== "text") return;
    const upper = el.value.toUpperCase();
    if (upper === el.value) return;
    const pos = el.selectionStart;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, upper);
    try {
      el.setSelectionRange(pos, pos);
    } catch (_) {}
  },
  true,
);

createRoot(document.getElementById("root")!, reactRootErrorOptions).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <AppUpdatePrompt app="finance" />
      <TextKeyboardHost capitalInputs />
    </QueryClientProvider>
  </StrictMode>,
);
