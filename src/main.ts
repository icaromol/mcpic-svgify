import { inject } from "@vercel/analytics";
import { applyOptOutParam, beforeSend } from "./analytics";
import { mountConverter } from "./converter";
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
if (root) mountConverter(root);
