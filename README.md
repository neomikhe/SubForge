# SubForge

**An AI subtitle studio that runs 100% in your browser. Your video never leaves your device.**

> 🚧 **Early development.** The transcription core works end to end; the editor is next. See the roadmap below.

Drop in a video, let Whisper transcribe it _on your own hardware_, fix the text on a real timeline, and export SRT/VTT/ASS — or burn the subtitles into the video. Free, unlimited, no account, no cloud.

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

## Privacy, concretely

Your media is read by the browser and processed in Web Workers on your machine. There is no backend, no account, no telemetry, no analytics.

The only network requests the app makes are:

- **Model weights** from the Hugging Face Hub (`huggingface.co`, `us.aws.cdn.hf.co`), downloaded once and cached by the browser.
- **The app's own assets**, served from the same origin — including the ONNX Runtime WebAssembly binary, deliberately self-hosted instead of pulled from a third-party CDN.

After the first run, it works offline. You can verify all of this in your browser's network tab.

## How it works

```
UI (React) ── state ── persistence (IndexedDB / OPFS)
   │
   ├── Decoder worker: media → 16 kHz mono PCM in 30s chunks
   ├── Whisper worker: ONNX via WebGPU, falling back to WASM
   └── Export worker: SRT/VTT/ASS serializers · ffmpeg.wasm for burn-in
```

The main thread only paints. Inference and decoding never block the UI, and the full video is never loaded into memory.

## Stack

Vite · React · TypeScript (strict) · [`@huggingface/transformers`](https://github.com/huggingface/transformers.js) (Whisper ONNX) · WebGPU with WASM fallback · Web Workers · IndexedDB · GitHub Pages

## Status

| Phase | Scope                                              | State   |
| ----- | -------------------------------------------------- | ------- |
| 0     | Scaffold, CI, transcription spike                  | ✅ done |
| 1     | Decoder worker, chunking, model picker, data model | 🚧 next |
| 2     | Segment editor, waveform, undo/redo, autosave      | ⏳      |
| 3     | SRT/VTT export & import, PWA, offline              | ⏳      |
| 4     | Public MVP release                                 | ⏳      |
| 5     | Word-level karaoke subtitles, burn-in, ASS styles  | ⏳      |

## Running it locally

```bash
npm install
npm run dev        # http://localhost:5173/SubForge/
```

Other scripts: `npm run build`, `npm run preview`, `npm run typecheck`, `npm run lint`, `npm run test`.

## Browser support

WebGPU gives the fastest inference; without it the app falls back to WASM automatically. A compatibility matrix with real measurements lands with the MVP.

| Browser       | Expected      |
| ------------- | ------------- |
| Chrome / Edge | WebGPU        |
| Firefox       | WASM fallback |
| Safari        | WASM fallback |

## Contributing

Issues and PRs are welcome — style presets, translations, and format parsers especially. The project is at an early stage, so open an issue before starting anything large.

## License

[MIT](LICENSE)
