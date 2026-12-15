# Contributing

## Layout

| Path | Role |
| --- | --- |
| `hooks/register.tsx` | wires session events to the voice |
| `hooks/controls.tsx`, `hooks/command.ts` | the two ways in: buttons, slash command |
| `hooks/actions.ts` | what the person can do |
| `hooks/engine.ts`, `hooks/tracking.ts` | run the Python engine, follow its state |
| `hooks/state.ts`, `hooks/window.ts` | session state, which session is on screen |
| `hooks/locales/` | interface texts (app language), spoken texts (voice language) |
| `engine/` | Python: text cleaning, state, synthesis and playback; `config.json` lists the voices |

## Rules

- Code, comments and file names are in English. Texts people see or hear are only in
  `hooks/locales/`.
- A new interface language is one file beside `en.ts`, typed `Messages`, added to
  `languages` in `index.ts`.
- Python follows PEP 8, with type hints and the standard library only.

## Try a change

    claude --plugin-dir <path of the clone>

## Check it

    claude plugin validate .
    claude plugin test .
    python -B tests/test_engine.py
