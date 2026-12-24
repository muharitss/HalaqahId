import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const cloudinaryPath = path.join(root, "src/lib/cloudinary.ts");
const cloudinaryContent = fs.readFileSync(cloudinaryPath, "utf8");
assert.ok(
  !cloudinaryContent.includes("VITE_CLOUDINARY_UPLOAD_PRESET"),
  "cloudinary.ts must not reference VITE_CLOUDINARY_UPLOAD_PRESET"
);
assert.ok(
  !cloudinaryContent.includes('append("upload_preset"'),
  'cloudinary.ts must not use unsigned append("upload_preset")'
);
assert.ok(
  cloudinaryContent.includes("/media/cloudinary-signature"),
  "cloudinary.ts must request signed upload parameters from /media/cloudinary-signature"
);

const tahfidzAiPath = path.join(root, "src/features/tahfidz-ai/hooks/useTahfidzAi.ts");
const tahfidzAiContent = fs.readFileSync(tahfidzAiPath, "utf8");
assert.ok(
  !tahfidzAiContent.includes("api.alquran.cloud"),
  "useTahfidzAi.ts must not call external api.alquran.cloud at runtime"
);

console.log("Security hygiene checks passed: cloudinary.ts & useTahfidzAi.ts");
