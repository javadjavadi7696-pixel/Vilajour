import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import "@fontsource-variable/vazirmatn";
import "react-multi-date-picker/styles/colors/teal.css";
import "./styles.css";
import App from "./App";
import { StoreProvider } from "./lib/store";
import { DataProvider } from "./lib/data";
import { ErrorBoundary } from "./components/ErrorBoundary";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <StoreProvider>
          <DataProvider>
            <ErrorBoundary>
              <App />
            </ErrorBoundary>
          </DataProvider>
        </StoreProvider>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>,
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((registration) => registration.update().catch(() => {}))
      .catch(() => {
        /* PWA نصب‌شدنی است حتی اگر ثبت service worker در دسترس نباشد */
      });
  });

  // اگر سرویس‌ورکر تازه‌ای کنترل صفحه را گرفت، یک‌بار بارگذاری کن تا بستهٔ
  // جدید (و بخش‌هایی مثل تب «آیکون») روی نسخهٔ کش‌شدهٔ قدیمی نماند.
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading || !navigator.serviceWorker.controller) return;
    reloading = true;
    window.location.reload();
  });
}
