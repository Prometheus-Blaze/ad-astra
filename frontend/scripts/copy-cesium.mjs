import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cesiumSource = path.resolve(__dirname, "../node_modules/cesium/Build/Cesium");
const cesiumDest = path.resolve(__dirname, "../public/cesium");

const dirs = ["Assets", "ThirdParty", "Workers", "Widgets"];

if (!fs.existsSync(cesiumSource)) {
  console.error("Cesium build folder not found at", cesiumSource);
  process.exit(1);
}

fs.mkdirSync(cesiumDest, { recursive: true });
for (const dir of dirs) {
  const src = path.join(cesiumSource, dir);
  const dst = path.join(cesiumDest, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dst, { recursive: true, force: true });
  }
}
console.log("Cesium static assets synced to public/cesium");
