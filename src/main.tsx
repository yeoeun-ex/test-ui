import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import RCTree from "./rcTree.tsx";
import ReactArborist from "./react_arborist.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* <App /> */}
    {/* <RCTree /> */}
    <ReactArborist />
  </StrictMode>
);
