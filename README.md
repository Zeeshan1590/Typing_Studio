# Typing Studio

Typing Studio is an offline Windows desktop typing tutor. It opens directly into adaptive paragraph practice and includes a training library, timed tests, and a keyboard simulator. [Release 3 notes](docs/release-3.md) · [Release 2 notes](docs/release-2.md) · [Development roadmap](docs/roadmap.md).

## Open the app

Download the Windows x64 installer from [GitHub Releases](https://github.com/Zeeshan1590/Typing_Studio/releases) and run it to install for the current user. If you package the app from source, you can also launch `release/win-unpacked/Typing Studio.exe` directly. Keep the unpacked executable with its supporting files.

Start typing the focused passage as soon as **Adaptive practice** opens. Completing a paragraph saves the result and loads fresh text. An error-free first pass earns a trophy that fades after two seconds. Use **Show hands** below the keyboard to toggle the hand guide.

Each profile remembers which passages it has seen. Stories continue in order, with classic fiction, research excerpts, and everyday writing in the rotation. Practice targets one weak key until you reach 19 of 20 first attempts across at least three completed paragraphs. The app checks mastered keys again in later sessions. The practice screen includes a two-minute daily goal, key-pair exercises, and a 60-second weekly benchmark.

Press **Esc** to pause. Losing focus pauses the timer. **Resume** returns focus to the passage. Use **Finish** to save a partial session and **Session history** to inspect results. **Drill library** opens the guided drills.

The virtual keyboard supports pointer input. Click a Shift key to latch it for one virtual character. Physical Shift remains held until release. Tab on a physical keyboard moves focus so that keyboard-only users can leave the typing workspace. Windows controls certain system shortcuts.

Space advances after the current word matches the passage, including capitals and punctuation. If a word contains a mistake, use **Backspace** to reach the highlighted letter, then retype from there. The final word follows the same rule.

## Choose a training mode

Open **Training library** in the sidebar. Choose **Left hand**, **Right hand**, or **Both hands** for row drills, words, and full-keyboard training. **Key-specific training** lets you select individual keys. The spacebar uses the active hand’s thumb in a single-hand exercise.

Choose **Typing practice → Continuous · fresh text** to keep typing newly generated passages until you select **Finish**. Choose **Typing test** for a preset or custom countdown. The first character starts the clock. Pausing also pauses the countdown. **Custom text** accepts pasted text or a local `.txt` file. **View report** shows speed, errors by target key and assigned finger, and a timeline of measured WPM.

## Personalize your studio

- In **Settings → Workspace → Word cursor**, choose **Glide**, **Hop**, **Pulse**, or **Instant** for movement between words. Each profile starts with Glide. Windows reduced-motion preferences turn off the transitions.
- Use the theme selector in the top bar, or **Settings → Appearance**, to choose **Studio graphite**, **Porcelain**, **Deep lagoon**, **Amber dusk**, or **Orchid arcade**. Orchid arcade color-codes the keycaps by finger. The adjacent arrow in the top bar cycles to the next theme.
- Open **Simulator controls** beside the keyboard layout indicator. Choose an overhead view, a desk angle, a hand close-up, or keyboard only. Adjust zoom and animation speed, toggle hand visibility, or choose **Lightweight 2D**. Both renderers place the hand guide over the actual keys.
- To use your own finger assignments, open **Simulator controls → Finger assignments**. Select a physical key, then choose its finger. For example, assign **Space** to **Left thumb**. The active profile remembers the change. Select **Standard** for that key or **Restore all standard assignments** to reset the profile's map.
- Open **Sound controls** below the keyboard or visit **Settings → Sound**. EG Oreo Classic is the default for new profiles. It uses individual key recordings with synthesized releases and special-key sounds. Other presets and Silent are available. [Audio, trophy, and reading credits](apps/desktop/renderer/public/licenses/Practice-assets.txt)
- Open **Dashboard** after saving a session. Select a key to inspect its measured accuracy and attempt count, or select a day in the activity grid to see its active practice time and session count.

## Run from source

From the repository root, use Node.js 24.22.3 x64 and npm on Windows. The following commands use PowerShell. On the development machine a verified portable Node distribution is already available inside `.tools`. In a new shell there, first run:

```powershell
$env:Path = (Resolve-Path '.tools/node-v24.22.3-win-x64').Path + ';' + $env:Path
```

```powershell
npm.cmd ci
npm.cmd start
```

Development dependencies and Electron binaries are downloaded during setup. Installed app operation is fully local. To verify or package:

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run test:renderer
npm.cmd run test:e2e
npm.cmd run package:win
```

## Structure and persistence

- `apps/desktop/electron/` owns the native window, sandboxed IPC and database lifetime.
- `apps/desktop/renderer/` contains the React workspace, keyboard, dashboard, session history, profiles and settings.
- `packages/typing/` implements scoring, input replay and the four introductory passages.
- `packages/keyboard/` defines US physical codes, display rows, standard finger assignments, per-profile overrides, and opposite-hand Shift guidance.
- `packages/simulator/` maps the key layout into the camera views and animates the GLB finger joints. The models ship under `apps/desktop/renderer/public/models/`.
- `packages/database/` initializes a versioned SQLite schema and uses Drizzle with Node's bundled SQLite driver. Profile replacement and deletion are transactional.
- `packages/sound/` plays the selected local switch samples through Web Audio. `scripts/assets.mjs` synthesizes the audio and stages the prebuilt icon. The optional `python scripts/brand.py` command regenerates the icon from local reference artwork at `images/animation.png` and requires Pillow.
- `tests/` contains engine, database, React and offline Electron integration checks. The [Release 2 file guide](docs/release-2.md#source-assets-and-test-coverage) identifies the simulator, feedback, sound, preference and desktop test files.

SQLite lives in the app's per-user data directory, normally `%APPDATA%/Typing Studio/studio.sqlite3`. Guest profiles do not require credentials. The renderer processes keys only inside the focused passage or through explicit virtual-key interaction. It does not register global shortcuts or background keyboard listeners. Raw key events are kept only in memory and replayed when saving. Persisted session data includes aggregate counts, missed target letters and speed samples. Repeating the same session ID cannot duplicate a result. Deleting a local profile also deletes its history.

## Measurement rules

- Elapsed time starts with the first evaluated character and excludes time spent paused. Active practice adds the intervals between evaluated inputs, capped at five seconds per gap. A single key awards no active time.
- Gross WPM is evaluated printable attempts divided by five and then by elapsed minutes. Net WPM subtracts surviving text errors per minute, with a floor of zero.
- Keystroke accuracy uses correct evaluated inputs divided by all evaluated inputs. A corrected error still counts against this measure. Final text accuracy compares the surviving buffer with its expected prefix.
- Backspace removes one buffered character. A misplaced space or an extra letter at a separator counts as a mistake and leaves the cursor in place. While the app prompts for Backspace, further printable presses count only toward the press total. A correct word counts when you enter its following space or finish the passage. Modifier presses, key releases, repeats, and backspaces are excluded from evaluated characters.
- No practice history produces an empty chart. A dash indicates that there is no measurement yet. Average session WPM is the mean of stored session net speeds. Aggregate accuracy is weighted by evaluated attempts.

The per-key accuracy display uses attempts and errors against the intended character. A mistyped `P` while the exercise requests `Q` counts against `Q`. Historical Release 1 sessions still contribute to overall session metrics and activity. Per-key percentages begin with sessions containing the newer attempt counters.
