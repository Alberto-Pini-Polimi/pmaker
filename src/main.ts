import "./styles.css";
import { mountApp } from "./app/app";

const root = document.querySelector<HTMLElement>("#app");

if (!root) {
  throw new Error("PMaker application root (#app) was not found.");
}

mountApp(root);
