# Typing Studio 0.3.2

## Word correction and cursor movement

Space advances after every letter in the current word matches the passage. At a mistake, the keyboard guide points to Backspace so you can erase back to the error and retype. A passage completes when the final word is correct. Timed exercises still stop at their deadline, and **Finish** can save a partial session. Repairs count toward final text accuracy while the original mistakes stay in input accuracy and the saved report.

**Settings → Workspace → Word cursor** offers **Glide** (the default), **Hop**, **Pulse**, and **Instant**. The choice is saved per profile. The cursor animates when it crosses a space in either direction and respects Windows reduced-motion settings.

## Learning modes

Open **Training library** in the sidebar, choose a mode and difficulty, review the generated passage, then select **Open exercise** or **Open typing test**.

| Mode | What you can practice |
| --- | --- |
| Left hand and Right hand | Home, top, and bottom rows, the full hand region, words, and numbers. Exercises follow the profile’s finger assignments. Both hands remain visible when hand guidance is enabled. The other hand rests and the active thumb handles Space. |
| Both hands | Row and full-keyboard drills, words, sentences, paragraphs, capitals, numbers, and punctuation. |
| Typing practice | Generated material with three difficulty settings. Weak-key practice uses up to six characters that the active profile actually missed. |
| Key-specific training | Select printable keys on the miniature keyboard. Select Space to separate groups. A single selected letter produces repetitions of that letter. |
| Custom text | Paste a passage or import a local UTF-8 `.txt` file. The editor normalizes spacing, line breaks, and common smart punctuation. It identifies characters outside the US keyboard layout before practice starts. |
| Typing test | Choose 15 or 30 seconds, 1, 3, 5, or 10 minutes, or a whole-number duration from 5 to 3,600 seconds. |

**Continuous · fresh text** generates another section as the cursor approaches the end of the current one. Generated timed exercises also extend automatically. Word, sentence, and paragraph practice draw from local vocabulary and sentence patterns. **Shuffle** changes the preview. **New exercise** starts a new sequence with the same options. A custom passage finishes when you reach its end or its optional timer expires.

## Hands and sound

Version 0.3.1 restores the Release 2 hand models, posture, translucent materials, theme colors, and lightweight overlay. All training modes animate those hands directly over the keys. Hand-specific lessons still guide the active hand and leave the other hand at rest. Both renderers highlight the selected training region.

Nine audible profiles are available in **Sound controls** and **Settings → Sound**. Cream tactile, Deep thock, Laptop scissor, and Buckling spring join the five Release 2 sounds. The 270 offline WAV files cover separate presses and releases, five key groups, and three variations. Silent mode, volume, and mute remain available.

## Timing, scoring, and storage

- Timing starts on the first evaluated character. Pauses and time spent outside the focused exercise stop the clock. A timed session ends at the configured deadline, including when there are no further keystrokes. Finishing early saves a partial result.
- **View report** and **Session history** show gross and net WPM, input and final-text accuracy, mistakes by target key and assigned finger, corrections, words, and speed samples. Samples reflect input events, with a final measured point at session end. The dashboard and history can be filtered by training mode.
- The renderer and database generate the same sequence from the exercise settings and seed. The desktop process replays the input and calculates the stored scores. The database stores the report and aggregates. The custom passage and raw event list are discarded after saving.
- Existing profile settings and session rows survive the migration from SQLite schema 1 to 2. Older session totals remain available. Per-finger training reports begin with Release 3 exercises. Each training exercise keeps the finger assignments used to generate it.
- Custom passages support up to 12,000 normalized characters. The existing session event ceiling saves a long run before 100,000 physical down and up events. **New exercise** continues practice with a fresh passage.

## Files and verification

| Files | Purpose |
| --- | --- |
| `packages/typing/training.ts` | Offline curriculum, normalized import, deterministic generation, growing passages, and historical weak-key selection. |
| `apps/desktop/renderer/src/TrainingLibrary.tsx`, `SessionBreakdown.tsx`, `training.css` | Exercise configuration, previews, accessible key selection, result timeline, and responsive layouts. |
| `packages/typing/engine.ts`, `packages/database/store.ts`, `packages/shared/types.ts` | Incremental live scoring, database migration, replay, and stored training reports. |
| `packages/simulator/handRig.ts`, `packages/simulator/layout.ts`, `KeyboardSimulator.tsx`, `SimulatorScene.tsx` | Hand appearance, movement, training regions, and active-hand guidance. |
| `packages/sound/waveform.ts`, `packages/shared/preferences.ts`, `apps/desktop/renderer/public/audio/` | Nine locally synthesized switch families and their packaged WAV files. |
| `tests/training.test.ts`, `tests/feedback.test.tsx`, `tests/desktop/training.spec.ts` | Curriculum restrictions, streaming and replay, deadlines, imported text, reports, sound decoding, and real Electron workflows. |

From the repository root in PowerShell, use the bundled Node installation on this machine.

```powershell
$env:Path = (Resolve-Path '.tools/node-v24.22.3-win-x64').Path + ';' + $env:Path
npm.cmd start
```

The Windows installer is `release/Typing-Studio-Setup-0.3.2.exe`. The unpacked executable is `release/win-unpacked/Typing Studio.exe` and requires its accompanying files. Release 4 covers adaptive skill scoring and personalized exercise selection. [Development roadmap](roadmap.md)

## Windows package verification for 0.3.2

All 63 unit and component tests passed, along with the production renderer check and four offline desktop tests against the packaged Windows x64 executable. The desktop tests verified word correction with physical and virtual keys, a running word transition in Chromium, saved accuracy after repair, and the selected cursor style after restarting. The package integrity check verified all 312 application archive files.

**Installer SHA-256**

`1B6E539C653EA2BA699D5AFF23290CC649162AD865034441CFDCB6A8EDF22706`

## Previous Windows distribution checks (0.3.0 and 0.3.1)

The unsigned x64 installer was tested on Windows 11 Enterprise, build 26100. The Release 3 upgrade check began with a staged Release 2 installation with a named profile, a non-default theme, and a three-character session. The upgraded app reopened the original profile and result with all three correct inputs at 100% accuracy. Windows 10 has not been separately tested.

The package check verified the integrity of all 312 application archive entries. The 311 bundled application and asset files also matched the final production output byte for byte. The installed executable and archive matched the packaged copies.

The 0.3.1 installer upgraded the same test installation and preserved the original profile, theme, and session. The Windows comparison tool opened the original 0.2.0 executable and installed 0.3.1 in separate test profiles using the same keyboard, camera, theme, and key inputs. The 3D guided pose and both lightweight poses produced identical screenshots. In the held-key 3D capture, 336 of 271,006 pixels differed, with six pixels differing by more than eight intensity levels. [Comparison script](../scripts/check-hand-appearance.mjs)

All 53 unit and component tests across 10 files and all four installed-app desktop tests passed. The production renderer check also passed against SQLite. Continuous-practice coverage included 250 successive generated paragraphs with no duplicate full paragraph.

**Installer SHA-256**

`93ADE873522381EC1E9ACDDCC818DCDED6296A44FC022241161A83BD792D6BF3`
