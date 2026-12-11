import NavBar from "../components/General/Landing/NavBar";
import "../index.css";
import "react-image-crop/dist/ReactCrop.css";
import { useEffect } from "react";
import Router from "next/router";

function MyApp({ Component, pageProps }) {
  useEffect(() => {
    function recover(error) {
      const message = `${error?.name || ""} ${error?.message || error || ""}`;
      if (!/ChunkLoadError|Loading (?:CSS )?chunk .+ failed|failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed/i.test(message)) return;
      const key = `chunk-reload:${window.__NEXT_DATA__.buildId}`;
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch {
        return; // Without a persistent guard, reloading could loop.
      }
      window.location.reload();
    }
    const onError = (event) => recover(event.error || event.message);
    const onRejection = (event) => recover(event.reason);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    Router.events.on("routeChangeError", recover);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      Router.events.off("routeChangeError", recover);
    };
  }, []);
  return (
    <>
      <NavBar />
      <main>
        <Component {...pageProps} />
      </main>
    </>
  );
}

export default MyApp;
