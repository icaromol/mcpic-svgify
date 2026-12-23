// node scripts/check-redirects.mjs <base-url> (prova os 301 das PT)
import { readFileSync } from "node:fs";

const usage = "usage: node scripts/check-redirects.mjs <base-url>";
if (["--help", "-h"].includes(process.argv[2])) {
  console.log(usage);
  process.exit(0);
}
const base = process.argv[2]?.replace(/\/+$/, "");
if (!base) {
  console.error(usage);
  process.exit(2);
}
const { redirects = [], rewrites = [] } = JSON.parse(
  readFileSync("vercel.json", "utf8"),
);
if (!redirects.length) throw new Error("no redirects in vercel.json");
const head = async (path) =>
  fetch(base + path, { method: "HEAD", redirect: "manual" });
let err = 0;
for (const rule of redirects) {
  const first = await head(rule.source),
    location = first.headers.get("location");
  if (first.status !== 301) {
    console.log(`FAIL ${rule.source}: ${first.status} (not 301)`);
    err++;
  }
  if (location !== rule.destination) {
    console.log(
      `FAIL ${rule.source}: wants ${rule.destination}, got ${location}`,
    );
    err++;
  }
  const second = await head(rule.destination),
    type = second.headers.get("content-type") ?? "";
  if (second.status !== 200) {
    console.log(`FAIL ${rule.destination}: ${second.status}`);
    err++;
  }
  if (!type.startsWith("text/html")) {
    console.log(`FAIL ${rule.destination}: type ${type}`);
    err++;
  }
}
const homeRewrite = rewrites.find((r) => r.source === "/pt");
const home = await head("/pt");
if (!homeRewrite) {
  console.log("FAIL: no rewrite for /pt");
  err++;
}
if (home.status !== 200) {
  console.log("FAIL /pt: ", home.status);
  err++;
}
if (err) process.exit(1);
