# Changelog

## 1.1.0 - 2026-12-16

- Settings pane: language, voice, what is read automatically, volume.
- Seven languages and 27 voices, each with its license and the size of its download.
- The mod downloads the synthesizer, the models and the voices itself, on request.
- Languages and voices can be added without code.
- The voice is now shared by every session. 1.0.0's is kept.
- The pronunciation list is now one file per language: move `pronunciation.json` to
  `pronunciation/french.json`.
- Reading no longer contacts Hugging Face: Pocket TTS did at each start.

## 1.0.0 - 2026-12-15

First public version.

- Reads the answers of the session on screen, with a local voice.
- Bar above the prompt: on or off, play, auto, stop, voice.
- `/read-aloud` command.
- Interface in English and French, following the desktop app's language.
