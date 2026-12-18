import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import { Providers } from "@/providers/Providers";
import { cormorantGaramond, inter } from "@/lib/fonts/local-fonts";
import * as Sentry from "@sentry/nextjs";
import "@/styles/global.css";

export const metadata: Metadata = {
  title: "IVIS Fit",
  description: "Panel del profe y app para alumnas",
  manifest: "/manifest.json",
  icons: {
    apple: "/icon-if-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "IVIS Fit",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f0f0f",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${cormorantGaramond.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{window.__pwaDeferredPrompt=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__pwaDeferredPrompt=e});window.addEventListener("appinstalled",function(){window.__pwaDeferredPrompt=null});var h=location.hostname,isLocal=h==="localhost"||h==="127.0.0.1"||h==="[::1]";if(isLocal&&"serviceWorker"in navigator){navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){var u=((r.active||r.installing||r.waiting||{}).scriptURL||"");return u.indexOf("pwa-dev-sw.js")===-1?r.unregister():Promise.resolve()}))}).then(function(){return navigator.serviceWorker.register("/pwa-dev-sw.js",{scope:"/"})}).catch(function(){})}else if("serviceWorker"in navigator){var swRecoveryKey="ivis-pwa-sw-recovery",swRecoveryVersion="v2";if(localStorage.getItem(swRecoveryKey)!==swRecoveryVersion){navigator.serviceWorker.getRegistrations().then(function(rs){if(!rs.length){try{localStorage.setItem(swRecoveryKey,swRecoveryVersion)}catch(e){}return}return Promise.all(rs.map(function(r){return r.unregister()})).then(function(){if("caches"in window){return caches.keys().then(function(keys){return Promise.all(keys.map(function(k){return caches.delete(k)}))})}}).then(function(){try{localStorage.setItem(swRecoveryKey,swRecoveryVersion)}catch(e){}location.reload()})}).catch(function(){})}else{navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){if(r.waiting)r.waiting.postMessage({type:"SKIP_WAITING"})})})}}}catch(e){}`,
          }}
        />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        <Script id="app-color-scheme-fouc" strategy="beforeInteractive">
          {`try{var a=localStorage.getItem("ivis-alumna-color-scheme");var p=localStorage.getItem("ivis-profe-color-scheme");var r=document.documentElement;if(a==="light"){r.setAttribute("data-alumna-color-scheme","light")}if(p==="light"){r.setAttribute("data-profe-color-scheme","light")}if(a==="light"||p==="light"){r.setAttribute("data-color-scheme","light");r.style.colorScheme="light"}}catch(e){}`}
        </Script>
        <Sentry.ErrorBoundary fallback={<div>Algo salió mal. Por favor, recarga la página.</div>}>
          <Providers>{children}</Providers>
        </Sentry.ErrorBoundary>
      </body>
    </html>
  );
}
