import { readFile } from "node:fs/promises";

for (const path of ["src/components/ProfileTab.jsx", "api/profile.js"]) {
  const content = await readFile(path);
  console.log(`FORMATTED_FILE:${path}:${content.toString("base64")}`);
}
