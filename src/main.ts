import { inject } from "@vercel/analytics";
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { applyOptOutParam, beforeSend } from "./analytics";
import { SvgEditor } from "./react/svg-editor";
import { mountFooter } from "./ui/site-footer";
import { mountHeader } from "./ui/site-header";
import "./style.css";

applyOptOutParam();
inject({ beforeSend });

const top = document.getElementById("site-top");
if (top) mountHeader(top);

const footerNav = document.getElementById("site-footer-nav");
if (footerNav) mountFooter(footerNav);

const root = document.getElementById("converter");
if (root) {
  const lang = document.documentElement.lang.toLowerCase().startsWith("pt")
    ? "pt"
    : "en";
  const app = createRoot(root);
  // Synchronous, so the editor is there when the page finishes loading.
  flushSync(() => app.render(createElement(SvgEditor, { lang })));
}
