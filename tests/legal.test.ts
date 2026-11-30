import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("Einstellungen verlinken Impressum und Datenschutz in neuem Tab", () => {
  const source = readFileSync("src/lib/components/Modals.svelte", "utf-8");
  const links = [...source.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map(([, attributes, label]) => ({
    label,
    ...Object.fromEntries([...attributes.matchAll(/([a-z]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])),
  }));
  const external = { target: "_blank", rel: "noopener noreferrer" };
  assert.deepEqual(links, [
    { label: "Impressum", href: "https://legal.tehwolf.de/impressum", ...external },
    { label: "Datenschutz", href: "https://legal.tehwolf.de/datenschutz", ...external },
  ]);
});

test("Am Rundenende sind die Einstellungen und damit die Rechtslinks erreichbar", () => {
  const modals = readFileSync("src/lib/components/Modals.svelte", "utf-8");
  const endPanel = modals.slice(
    modals.indexOf("<!-- Rundenende -->"),
    modals.indexOf("<!-- Einstellungen -->"),
  );
  assert.match(endPanel, /<button [^>]*onclick=\{onopensettings\}[^>]*>\{t\.settings\}<\/button>/);
  assert.match(
    readFileSync("src/App.svelte", "utf-8"),
    /onopensettings=\{\(\) => \(settingsOpen = true\)\}/,
  );
});
