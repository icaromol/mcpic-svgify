import type { BeforeSend } from "@vercel/analytics";

// Same key the Vercel docs use for opting out of Web Analytics.
const KEY = "va-disable";

function readFlag(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

// Visiting any page with ?va-disable=1 turns the filter on in this browser, ?va-disable=0 turns it off.
export function applyOptOutParam(): void {
  const url = new URL(location.href);
  const value = url.searchParams.get(KEY);
  if (value === null) return;
  try {
    if (value === "0") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "1");
  } catch {
    return;
  }
  url.searchParams.delete(KEY);
  history.replaceState(history.state, "", url);
}

export const beforeSend: BeforeSend = (event) => (readFlag() ? null : event);
