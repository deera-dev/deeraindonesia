import { preloadWhenIdle } from "@deera/shared/components/RouteProgress";
import { RouterProvider } from "@tanstack/react-router";
import { useEffect } from "react";
import { FREQUENT_PAGES, router } from "./router";
import ToastContainer from "./shared/components/ToastContainer";

export default function App() {
  useEffect(() => preloadWhenIdle(FREQUENT_PAGES), []);
  return (
    <>
      <RouterProvider router={router} />
      <ToastContainer />
    </>
  );
}
