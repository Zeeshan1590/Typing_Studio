# Typing Studio development plan

1. **Desktop foundation (0.1).** Ship a Windows installer with a sandboxed Electron renderer, offline React workspace, physical/on-screen keyboard, local SQLite profiles, settings, scored sessions and history. Gate on automated engine, database, UI and packaged-app checks.
2. **Keyboard simulator and audio (0.2).** Drive rigged GLB hands and key movement from physical or on-screen input. Include four camera views, a lightweight overlaid 2D hand guide, five synthesized switch sounds and silent mode, five profile-specific themes, and measured dashboard insights. [Release 2 notes](release-2.md).
3. **Learning system (0.3).** Hand-specific and row drills, key selection, fresh continuous practice, custom text and file import, timed tests, detailed saved reports, and the Release 2 hand guide. [Release 3 notes](release-3.md).
4. **Adaptive intelligence.** Add longitudinal key and transition observations, Bayesian smoothing, mastery across sessions, and weighted generation with explanations.
5. **Profiles and progression.** Add XP ledgers, streaks, achievements, optional verified online accounts and idempotent sync using Fastify/PostgreSQL.
6. **NPC games.** Add the independent simulation, seven game modes, comparable scoring and validated local rewards.
7. **Online multiplayer.** Add server-issued matches, rooms, matchmaking, reconnect and authoritative WebSocket event validation.
8. **Production polish.** Expand analytics, cosmetics, accessibility and performance coverage, updates and signed distribution.

The desktop main process owns database access. A sandboxed preload exposes a narrow typed API. The renderer owns active practice and presentation. TypeScript packages implement keyboard mapping and scoring independently of React. The main process calculates the session totals again before saving them in SQLite. The first two releases load their fonts, models, and audio from local assets.
