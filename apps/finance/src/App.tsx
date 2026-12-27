import { preloadWhenIdle } from "@deera/shared/components/RouteProgress";
import ToastContainer from "@deera/shared/components/ToastContainer";
import { RouterProvider } from "@tanstack/react-router";
import { useEffect } from "react";
import { FREQUENT_PAGES, router } from "./router";
import ConfirmDialog from "./shared/components/ConfirmDialog";

export default function App() {
  useEffect(() => preloadWhenIdle(FREQUENT_PAGES), []);
  return (
    <>
      <RouterProvider router={router} />
      <ConfirmDialog />
      <ToastContainer />
    </>
  );
}
