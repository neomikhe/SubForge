# SubForge

**An AI subtitle studio that runs 100% in your browser. Your video never leaves your device.**

> 🚧 **Early development.** Transcription and the editor work end to end, and the app runs offline after the first use. Burn-in and word-level karaoke subtitles are next. See the roadmap below.

Drop in a video, let Whisper transcribe it _on your own hardware_, fix the text on a real timeline, and export SRT or VTT. Free, unlimited, no account, no cloud.

---

## Why

Subtitling today means picking your poison:

| Tool                    | Price     | Local & private | Full editor               |
| ----------------------- | --------- | --------------- | ------------------------- |
| Kapwing / Veed          | $12–30/mo | ❌ cloud upload | ✅                        |
| Subtitle Edit / Aegisub | Free      | ✅              | ✅ desktop-only, dated UX |
| Browser Whisper demos   | Free      | ✅              | ❌ transcription only     |
| **SubForge**            | **Free**  | **✅**          | **✅**                    |

Automatic transcription always needs manual correction. Existing in-browser Whisper tools hand you a raw SRT and stop there. SubForge is the studio around it.

## What works today

- **Transcribe** audio or video with Whisper (tiny, base or small), on WebGPU with an automatic WASM fallback.
- **Honest progress**: long media is processed in slices, so the bar reflects real work and segments appear as they are produced. A running transcription can be cancelled.
- **Edit against the video**: the playing segment is highlighted and centred, clicking a timecode seeks, and text and timecodes are editable inline. Split at the playhead, merge with the next, nudge by ±100 ms, find and replace, undo and redo.
- **Never lose work**: projects autosave to IndexedDB and reopen from a recent list.
- **Import and export** SRT and VTT — you can edit existing subtitles without transcribing anything.
- **Works offline** after the first run, and installs as a PWA.

## Privacy, concretely

Your media is read by the browser and processed in a Web Worker on your machine. There is no backend, no account, no telemetry, no analytics.

The only network requests the app makes are:

- **Model weights** from the Hugging Face Hub (`huggingface.co`, `us.aws.cdn.hf.co`), downloaded once and cached by the browser.
- **The app's own assets**, served from the same origin — including the ONNX Runtime WebAssembly binary, deliberately self-hosted instead of pulled from a third-party CDN.

Projects are stored locally in IndexedDB, and only the subtitles and their metadata are stored — never your media file.

This is verifiable, not just a claim: with the server stopped and the model already cached, a full transcription runs with no network requests at all. Open your browser's network tab and check.

## How it works

```
UI (React) ── store (Zustand + undo/redo) ── IndexedDB
   │
   ├── Whisper worker: ONNX via WebGPU, falling back to WASM
   │     5-minute slices, each internally chunked at 30s with overlap
   │
   └── Subtitle core: SRT/VTT parsers and serializers, segment operations
```

The main thread only paints. Inference never blocks the UI, and the full video is never loaded into memory.

## Stack

Vite · React · TypeScript (strict) · [`@huggingface/transformers`](https://github.com/huggingface/transformers.js) (Whisper ONNX) · WebGPU with WASM fallback · Web Workers · Zustand · IndexedDB · vite-plugin-pwa · GitHub Pages

## Status

| Phase | Scope                                                       | State          |
| ----- | ----------------------------------------------------------- | -------------- |
| 0     | Scaffold, CI, transcription spike                           | ✅ done        |
| 1     | Slice pipeline, real progress, SRT/VTT core, drag & drop    | ✅ done        |
| 2     | Segment editor, undo/redo, find & replace, autosave         | ✅ done        |
| 3     | Export/import UI, PWA offline, onboarding                   | 🚧 in progress |
| 4     | Public MVP release                                          | ⏳             |
| 5     | Waveform, word-level karaoke subtitles, burn-in, ASS styles | ⏳             |

## Running it locally

```bash
npm install
npm run dev        # http://localhost:5173/SubForge/
```

Other scripts: `npm run build`, `npm run preview`, `npm run typecheck`, `npm run lint`, `npm run test`.

The service worker only exists in a production build, so test offline behaviour with `npm run build && npm run preview`.

## Browser support

WebGPU gives the fastest inference; without it the app falls back to WASM automatically.

| Browser                 | Backend       | Tested      |
| ----------------------- | ------------- | ----------- |
| Chrome / Edge (desktop) | WebGPU        | ✅ verified |
| Firefox                 | WASM fallback | not yet     |
| Safari (macOS/iOS)      | WASM fallback | not yet     |
| Mobile                  | ❓            | not yet     |

Reference measurement: 10 minutes of audio transcribed in 53 seconds with `whisper-tiny` on WebGPU. Reports from other hardware are very welcome — open an issue.

## Contributing

Issues and PRs are welcome — style presets, translations, and format parsers especially. The project is at an early stage, so open an issue before starting anything large.

## License

[MIT](LICENSE)
