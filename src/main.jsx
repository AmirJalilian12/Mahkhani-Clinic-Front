import { createRoot } from "react-dom/client";
import { App } from "./app.jsx";
import { createApi } from "./core/api.mjs";
import { samples } from "./core/samples.mjs";
import { ServicesContext } from "./core/services.jsx";
import { createSession } from "./core/session.mjs";

const demo = new URLSearchParams(location.search).get("demo") === "1";
const session = createSession();
const api = createApi({ session, preview: demo ? samples : null });

createRoot(document.getElementById("root")).render(
  <ServicesContext.Provider value={{ api, session, demo }}>
    <App />
  </ServicesContext.Provider>,
);
