import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./shared/components/ProtectedRoute";
import { LoginPage } from "./features/auth";
import { AdminPage } from "./features/produk";
import { HistoryPage } from "./features/history";
import { NotifikasiPage } from "./features/notifikasi";
import { TrafikKatalogPage } from "./features/trafik-katalog";
import { TransferPage } from "./features/transfer";
import { StokOpnamePage } from "./features/stok-opname";
import { BenarkanStokPage } from "./features/benarkan-stok";
import { BukuPotonganPage } from "./features/buku-potongan";
import { ProduksiBahanPage } from "./features/produksi-bahan";
import { ProduksiRecordPage } from "./features/produksi-record";
import { ProduksiHPPPage } from "./features/produksi-hpp";
import { ProduksiSampelPage } from "./features/produksi-sampel";
import { ProduksiJahitPage } from "./features/produksi-jahit";
import { CmtPage } from "./features/cmt";
import { AnalyticsPage } from "./features/analytics";
import { PelangganPage } from "./features/pelanggan";
import { PasarRestockPage } from "./features/pasar-restock";
import { CalonCustomerPage } from "./features/calon-customer";
import { TokoPage } from "./features/ngorder";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          index
          element={
            <ProtectedRoute>
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/trafik"
          element={
            <ProtectedRoute>
              <TrafikKatalogPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifikasi"
          element={
            <ProtectedRoute>
              <NotifikasiPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <HistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/transfer"
          element={
            <ProtectedRoute>
              <TransferPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/stok-opname"
          element={
            <ProtectedRoute>
              <StokOpnamePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/stok-opname/benarkan-stok"
          element={
            <ProtectedRoute>
              <BenarkanStokPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buku-potongan"
          element={
            <ProtectedRoute>
              <BukuPotonganPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pelanggan"
          element={
            <ProtectedRoute>
              <PelangganPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pasar-restock"
          element={
            <ProtectedRoute>
              <PasarRestockPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calon-customer"
          element={
            <ProtectedRoute>
              <CalonCustomerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ngorder"
          element={
            <ProtectedRoute>
              <TokoPage />
            </ProtectedRoute>
          }
        />

        <Route path="/produksi" element={<Navigate to="/produksi/sampel" replace />} />
        <Route
          path="/produksi/bahan"
          element={
            <ProtectedRoute>
              <ProduksiBahanPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/produksi/record"
          element={
            <ProtectedRoute>
              <ProduksiRecordPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/produksi/hpp"
          element={
            <ProtectedRoute>
              <ProduksiHPPPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/produksi/sampel"
          element={
            <ProtectedRoute>
              <ProduksiSampelPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/produksi/jahit"
          element={
            <ProtectedRoute>
              <ProduksiJahitPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/produksi/cmt"
          element={
            <ProtectedRoute>
              <CmtPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
