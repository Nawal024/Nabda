/**
 * يجهّز ملفات الذكاء الاصطناعي محليًا داخل public/ حتى يعمل التطبيق بدون إنترنت:
 *   1) ملفات WASM الخاصة بـ MediaPipe (تُنسخ من node_modules)
 *   2) موديل Pose Landmarker Lite (يُحمّل مرة واحدة من خوادم Google)
 *
 * يعمل تلقائيًا بعد `npm install`، ويمكن تشغيله يدويًا: `npm run setup:assets`
 * لا يوقف التثبيت إذا فشل التحميل؛ التطبيق يرجع وقتها لتحميل الموديل من الإنترنت.
 */
import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const wasmSrc = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const wasmDest = join(root, 'public', 'mediapipe');
const modelDest = join(root, 'public', 'models', 'pose_landmarker_lite.task');
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

function copyWasm() {
  if (!existsSync(wasmSrc)) {
    console.warn('[nabda] لم أجد ملفات MediaPipe في node_modules — شغّلي npm install أولًا.');
    return;
  }
  mkdirSync(wasmDest, { recursive: true });
  for (const file of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
    copyFileSync(join(wasmSrc, file), join(wasmDest, file));
  }
  console.log('[nabda] ✓ نُسخت ملفات WASM إلى public/mediapipe');
}

async function downloadModel() {
  if (existsSync(modelDest) && statSync(modelDest).size > 1_000_000) {
    console.log('[nabda] ✓ الموديل موجود مسبقًا');
    return;
  }
  try {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    mkdirSync(dirname(modelDest), { recursive: true });
    writeFileSync(modelDest, buf);
    console.log(`[nabda] ✓ حُمّل الموديل (${(buf.length / 1e6).toFixed(1)} MB) إلى public/models`);
  } catch (err) {
    console.warn(`[nabda] تعذّر تحميل الموديل (${err.message}). التطبيق سيحمّله من الإنترنت عند التشغيل.`);
  }
}

copyWasm();
await downloadModel();
