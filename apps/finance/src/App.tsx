import ToastContainer from "@deera/shared/components/ToastContainer";
import { RouterProvider } from "@tanstack/react-router";
import { router } from "./router";
import ConfirmDialog from "./shared/components/ConfirmDialog";

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <ConfirmDialog />
      <ToastContainer />
    </>
  );
}
