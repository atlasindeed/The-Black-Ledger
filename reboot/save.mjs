import { upgrade } from "./game.mjs";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
export function save(s, path) {
  writeFileSync(path + ".tmp", JSON.stringify(s));
  renameSync(path + ".tmp", path);
}
export function load(path) {
  const s = JSON.parse(readFileSync(path));
  return upgrade(s);
}
