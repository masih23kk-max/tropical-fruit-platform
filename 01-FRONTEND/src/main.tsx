import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import PublicOrder from "./PublicOrder";
import "./index.css";
const path=window.location.pathname.split("/").filter(Boolean);
const publicMode=path[0]==="order"||path[0]==="kiosk";
const slug=path[1]||"";
createRoot(document.getElementById("root")!).render(<React.StrictMode>{publicMode&&slug?<PublicOrder slug={slug} mode={path[0] as "order"|"kiosk"}/>:<App/>}</React.StrictMode>);
