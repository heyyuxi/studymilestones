# StudyMilestones

**Real progress. Real skills. Real achievements.**

A local-first, GitHub-connected learning workspace with Steam-inspired achievements. Plan your study, track real practice, and review milestones.

StudyMilestones is the presentation layer of an existing AI-assisted learning workflow, not a standalone LLM tutor or grading engine. An independent project, not affiliated with GitHub or Valve. The default showcase uses **fictional sample data** and requires no account.

![Today view with fictional sample data](https://heyyuxi.github.io/studymilestones/media/today-demo.png)

## Tactile interactions

**Activity tiles**: responsive hover lift, intensity and daily commit details.

![Mouse moving across the activity tiles](docs/activity-hover.gif)

**Achievement cards**: pointer-driven 3D tilt, moving sheen and rarity-aware edge glow.

![Mouse moving across achievement cards](docs/achievement-hover.gif)

Captured from the live browser demo with fictional sample data; the cursor is overlaid for visibility. Motion respects reduced-motion preferences in the actual application.

## What you can explore

- **Today:** a compact learning desk with scheduled practice, a GitHub-style activity ledger and an achievement overview.
- **Journey:** dated learning records and separate diagnostic progress; repository activity is not used as a mastery score.
- **Achievements:** evidence-backed unlock states, difficulty-based rarity, interactive collectible treatments and a separate illustrative roadmap of planned challenges.
- **Appearance:** three themes, three activity-graph styles, keyboard navigation and reduced-motion controls.

This portfolio edition demonstrates a local-first UI, a versioned snapshot contract and explicit separation of demo data from personal integrations. The default demo uses only fictional records; private learning data, credentials and configuration are not included.

## Try the demo

**[Open the live browser demo](https://heyyuxi.github.io/studymilestones/)**: no sign-in, installation, or API key. Uses fictional sample data only.

For offline use, download or clone this repository, then open `frontend/index.html` in a modern browser. No account, API key, server, installation, or network access is required. Use keys 1-3 to switch the main views, select activity cells to inspect daily counts, explore achievement tiers and open Settings to change appearance.

![Achievements view with fictional sample data](https://heyyuxi.github.io/studymilestones/media/achievements-demo.png)

## Architecture

    Vanilla HTML / CSS / JavaScript
                  |
          versioned JSON snapshot
                  |
        Tauri 2 / Rust native IPC
             /            \
        Demo fixture    Python adapter (explicit opt-in)

The native demo uses an embedded JSON fixture and blocks personal workspace launch and external link actions. The optional personal mode uses the same UI with a read-only adapter for existing Calendar, Sheets and GitHub CLI integrations. The renderer cannot provide an arbitrary native command or executable path. Repository activity is not mastery; planned challenges are not earned achievements. The public candidate includes a generic illustrative challenge list rather than a private curriculum.

## Run and test on Windows

Requirements for the native build: Rust/Cargo, MSVC C++ build tools, and WebView2. Python 3.10+ is needed for adapter development; Node.js is needed for the JavaScript syntax check.

    python -B -m unittest discover -s tests -v
    node --check frontend/app.js
    cd src-tauri
    cargo test --locked
    cargo build --locked

Run src-tauri/target/debug/studymilestones.exe from the repository root (or target/debug/studymilestones.exe from src-tauri). No installer is provided in this candidate.

## Optional personal mode

This is an advanced development integration, not a general-purpose account setup wizard. It assumes existing authorized CLI clients and the documented learning-record conventions: Calendar events prefixed Learning |, a Dashboard sheet with diagnostic values, and ACHIEVEMENTS.md / LEARNING_LOG.md in the chosen GitHub repository. The current adapter uses Asia/Shanghai dates.

1. Copy config.example.json to a private path outside the repository. Set absolute paths and your own source identifiers; use only trusted local executables and read permissions.
2. In PowerShell, set STUDYMILESTONES_PERSONAL_CONFIG to the absolute path of that private JSON file, then launch the native executable from that same shell. Remove the environment variable for default demo mode.
3. An optional browser preview can be generated with python preview.py --personal-config PATH_TO_CONFIG; the output is ignored by Git and contains private data.

Personal configuration is explicit; invalid configuration is not replaced with demo data. Restart after configuration changes. Never publish real snapshots, credentials, or private configuration. Live account integration was not exercised in this candidate.

## Verification and limits

Local Windows candidate (source only; no executable redistribution): Python unit tests, Rust unit tests, offline native debug build and demo launch; isolated Chrome demo interaction, responsive layout, and synthetic personal rendering checks. Screenshots were captured from the demo itself. The candidate is not a production installer, cross-platform release, or full security certification.

## License and development notes

This repository is a source-available portfolio edition, not an open-source release. See [LICENSE](LICENSE) for the limited evaluation permission; third-party licenses remain applicable. The original application was developed with AI assistance and human-directed product and design decisions. This public edition omits private records and configuration.

Design inspiration: GitHub's contribution calendar and Steam-style achievement displays. StudyMilestones is independent and is not affiliated with GitHub or Valve. Local design reference materials included [Emil Skills](https://github.com/emilkowalski/skills) and [Motion Primitives](https://github.com/ibelick/motion-primitives); their source trees are not bundled here.

Dependency license metadata for the Windows build is documented in [docs/dependency-licenses.md](docs/dependency-licenses.md). Dependencies are obtained separately through Cargo. No precompiled binaries or third-party dependency source trees are distributed in this edition.

A December 17, 2026 local cross-check against the public OSV crates.io archive found no matching known vulnerability records in the locked registry package versions, and three unmaintained-package notices (zbus_names, zvariant, zvariant_derive). This is a point-in-time, limited check, not a security guarantee.
