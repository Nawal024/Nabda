<div align="center">

# Nabda · نبضة

**A camera-based CPR coach that runs in your phone's browser**

Guides anyone through the first critical minutes of cardiac arrest, until paramedics arrive.

[**Live Demo**](https://your-demo-link.vercel.app)  · [العربية](#arabic)

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-0097A7?logo=google&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline-5A0FC8?logo=pwa&logoColor=white)

</div>

> [!IMPORTANT]
> Nabda is a guidance and training tool, **not a medical device**. In an emergency, call your local emergency number (997 in Saudi Arabia) first.

---

## The Problem

When someone's heart stops, every minute without CPR lowers their chance of survival. Most bystanders don't know the right rhythm, stop from stress or fatigue, or never start for fear of doing it wrong. Yet almost every one of them has a phone in their pocket.

## The Solution

Place your phone on the floor beside you and start compressions. Nabda:

- **Watches your hands** and counts compressions in real time through the front camera.
- **Corrects your rhythm by voice**: "Faster", "Slower", "Don't stop", backed by a steady 110 BPM metronome (target range: 100–120 compressions/min).
- **Reminds you to swap** every two minutes so fatigue doesn't weaken compressions.
- **Generates a paramedic handoff report** as a QR code: CPR duration, compression count, average rate, and pauses.

## Screenshots

<div align="center">

| Home | Live Coach | Handoff Report |
|:---:|:---:|:---:|
| <img src="docs/screenshots/home.png" width="220"> | <img src="docs/screenshots/coach.png" width="220"> | <img src="docs/screenshots/report.png" width="220"> |

</div>

## Why Nabda

| | |
|---|---|
| **Private by design** | AI runs entirely on-device; no camera frame ever leaves the phone. The report is encoded in the URL itself, so patient data never reaches a server. |
| **Works offline** | An installable PWA that caches the model and assets after the first visit. |
| **No install needed** | Just a link that opens in any mobile browser. |
| **Nothing automatic** | Nabda never calls emergency services or sends messages on its own, to avoid false reports. "Call 997" opens the phone dialer and "Share location" prepares a message with your location. The user always makes the final tap. |
| **Works without a camera** | If camera access is denied, the metronome keeps running and the rate is measured from screen taps. |

## User Flow

```
Emergency contacts (first launch) → Home → Call & share location → Check breathing
        → Place phone → Live coach ⇄ Swap alert → Handoff report + QR
```

A separate **Training mode** scores your performance on a CPR manikin or pillow.

## How It Works

```
Front camera ─▶ MediaPipe Pose (on-device) ─▶ wrist position per frame
        ─▶ Compression detector (signal processing) ─▶ count + rate
        ─▶ Voice feedback + metronome ─▶ Session recorder ─▶ Handoff report / QR
```

1. **Computer vision:** [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) runs in the browser via WASM + GPU.
2. **Compression detector:** smooths the wrist motion signal, computes an adaptive motion range, counts each compression using dual thresholds with hysteresis to prevent double-counting, and calculates the rate from the last 5 compressions. Automated tests verify ≥ 95% counting accuracy between 80 and 140 compressions/min.
3. **Audio:** a precise metronome built on the Web Audio API, plus voice prompts that adapt to the user's performance.
4. **Report:** the session summary is encoded in the URL fragment (after `#`), which browsers never send to a server.

## Getting Started

**Requirements:** [Node.js](https://nodejs.org) 20+

```bash
git clone https://github.com/<username>/nabda.git
cd nabda
npm install        # installs dependencies and prepares model files automatically
npm run dev        # http://localhost:5173
```

**Testing on a phone:** browsers only allow camera access over HTTPS, so run:

```bash
npm run dev:phone  # HTTPS server on your local network
```

Then open `https://<your-computer-ip>:5173` on a phone connected to the same Wi-Fi and accept the certificate warning.

| Command | Description |
|---|---|
| `npm test` | Run compression-detection algorithm tests |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run setup:assets` | Re-download model and WASM files |

**Best phone placement:** standing upright on the floor, to the side, about one meter away, with shoulders and arms in view.

## Project Structure

```
src/
├── app/          screen navigation and app state
├── screens/      one screen per step of the emergency flow
├── components/   shared UI components
├── lib/
│   ├── pose/     pose model and compression-counting algorithm
│   ├── coach/    engine connecting camera, model, audio, and session
│   ├── audio/    metronome and voice guidance
│   ├── session/  session recording, summary, and report encoding
│   └── platform/ calling, messaging, location, and local storage
├── i18n/         Arabic and English strings
└── styles/       brand design tokens
tests/            Vitest tests
```

## Limitations & Roadmap

The current version does **not** measure compression depth, diagnose cardiac arrest, or cover pediatric/infant CPR.

- [ ] Estimate compression depth from shoulder movement
- [ ] Pediatric and infant CPR mode
- [ ] Validation with certified first-aid instructors on real training manikins
- [ ] Optional integration with emergency dispatch systems where an official API exists

> **iOS note:** Safari may mute web audio during a phone call. If that happens, the counter and feedback stay clearly visible on screen.

## Tech Stack

React 19 · TypeScript · Vite · MediaPipe Tasks Vision · Web Audio API · PWA (Workbox) · Vitest

## About


**Nawal Al-Zubaidi** · [https://nawalportfolio.vercel.app/](#)

## License

[MIT](LICENSE)

---

<a id="arabic"></a>

<div dir="rtl">

## العربية

**نبضة** مدرّب إنعاش قلبي رئوي (CPR) يعمل بكاميرا الجوال مباشرةً من المتصفح، ويوجّه أي شخص في الدقائق الأولى من السكتة القلبية حتى يصل المسعف.

> نبضة أداة توجيه وتدريب، وليست جهازًا طبيًا. في الطوارئ اتصل بالإسعاف (997) أولًا.

### المشكلة

حين يتوقف قلب شخص أمامك، كل دقيقة بدون إنعاش تقلّل فرصة نجاته. أغلب من يشهدون الموقف لا يعرفون الإيقاع الصحيح، أو يتوقفون من التوتر والتعب، أو لا يبدؤون أصلًا خوفًا من الخطأ. والجوال موجود في يد كل واحد منهم.

### الحل

تضع الجوال على الأرض بجانبك وتبدأ الضغط، ونبضة:

- **ترى يديك** وتعدّ الضغطات لحظة بلحظة عبر الكاميرا الأمامية.
- **تصحّح إيقاعك بالصوت** («أسرع»، «أبطأ»، «لا تتوقف») مع مترونوم ثابت على 110 ضغطة/دقيقة (النطاق الموصى به 100–120).
- **تنبّهك للتبديل** كل دقيقتين حتى لا يضعف الضغط من التعب.
- **تجهّز تقرير تسليم للمسعف** برمز QR: مدة الإنعاش، عدد الضغطات، متوسط الإيقاع، والانقطاعات.

### ما يميّزها

- **خصوصية كاملة:** الذكاء الاصطناعي يعمل داخل الجوال، ولا يخرج أي إطار من الكاميرا، ولا تصل بيانات المصاب لأي خادم.
- **تعمل بدون إنترنت** بعد أول فتح، وبدون تثبيت.
- **لا شيء تلقائي:** لا تتصل بالإسعاف ولا ترسل رسائل من تلقاء نفسها تجنّبًا للبلاغات الخاطئة، والقرار للمستخدم دائمًا.
- **تكمل بدون كاميرا:** يستمر المترونوم ويُحسب الإيقاع من لمسات الشاشة.

### التشغيل

```bash
npm install && npm run dev        # على الكمبيوتر
npm run dev:phone                 # HTTPS على الشبكة المحلية لتجربة الكاميرا من الجوال
```

**نوال الزبيدي**

</div>
