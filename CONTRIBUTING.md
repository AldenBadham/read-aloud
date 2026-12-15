# Contributing

## Layout

| Path | Role |
| --- | --- |
| `hooks/register.tsx` | wires session events to the voice |
| `hooks/controls.tsx`, `hooks/settings.tsx`, `hooks/command.ts` | the three ways in: bar, settings pane, slash command |
| `hooks/actions.ts` | what the person can do |
| `hooks/engine.ts`, `hooks/tracking.ts` | run the Python engine, follow its state |
| `hooks/state.ts`, `hooks/window.ts` | session state, which session is on screen |
| `hooks/locales/` | interface texts |
| `engine/` | Python: text cleaning, state, downloads, synthesis and playback |
| `engine/catalog.json` | languages, what voices say in each, voices and their licenses |

## Rules

- Code, comments and file names are in English. Texts people see are only in
  `hooks/locales/`, those they hear in `engine/catalog.json`.
- A new voice language: see [docs/ADDING_A_LANGUAGE.md](docs/ADDING_A_LANGUAGE.md).
- A new interface language is one file beside `en.ts`, typed `Messages`, added to
  `languages` in `index.ts`.
- Python follows PEP 8, with type hints and the standard library only.

## Try a change

    claude --plugin-dir <path of the clone>

## Check it

    claude plugin validate .
    claude plugin test .
    python -B tests/test_engine.py
