# read-aloud

A mod for Claude Code that reads Claude's answers aloud in the desktop app, with a
voice that runs on your computer ([Pocket TTS](https://github.com/kyutai-labs/pocket-tts)).
Once set up it uses no network, and it never uses tokens. Windows only.

The voices speak French. The interface is in English or French, as the desktop app.

## Use

An answer is read when its turn ends, if the voice is on and the session is on
screen. Sending a message cuts the reading. The bar above the prompt:

| Place | Control | Role |
| --- | --- | --- |
| left | 🔊 / 🔇 | voice on or off in this session |
| middle | ▶ | play, or replay, the last message, even with the voice off |
| middle | 🔁 / ⊘ | auto on or off: every session speaks, unless turned off there |
| middle | ■ | stop; dimmed while nothing is read |
| right | list | the voice |

The same from the keyboard: `/read-aloud on|off|play|stop|auto|<voice>`.

## Setup

Needs Windows, the Claude desktop app and Python 3.10 or later (`python` on the `PATH`).

1. Download `pocket-tts-3.3.0-x86_64-pc-windows-msvc.zip` from the
   [Pocket TTS v4.0.1 release](https://github.com/kyutai-labs/pocket-tts/releases/tag/v4.0.1)
   and put `pocket-tts.exe` in `~/.claude/read-aloud/bin`.
2. Download the model and the voices, once, in PowerShell:

   ```powershell
   $env:HF_HOME = "$HOME\.claude\read-aloud\model"
   foreach ($voice in "estelle", "paul") {
     & "$HOME\.claude\read-aloud\bin\pocket-tts.exe" generate --language french --voice $voice --text "Bonjour." --output-path "$env:TEMP\read-aloud.wav"
   }
   ```

3. Install the mod:

   ```powershell
   claude plugin install read-aloud --marketplace AldenBadham/read-aloud
   ```

   In the desktop app: **+** next to the prompt box, **Plugins**, **Add marketplace**
   with `AldenBadham/read-aloud`, then **Add plugin**.

Optional: `~/.claude/read-aloud/pronunciation.json` maps a written word to the way
it is said, such as `{ "PR": "pé erre" }`.

## Options

| Option | Default | Role |
| --- | --- | --- |
| `python` | `python` | command or path of Python |
| `dataFolder` | `~/.claude/read-aloud` | synthesizer, model, pronunciation list and state |

To speak another language, change `speech_language` and `voices` in
`engine/config.json`, and add its spoken texts to `hooks/locales/spoken.ts`.

## Troubleshooting

- **No bar:** start a new session; a mod loads with the session.
- **Nothing is heard:** look at `state/error.log` in the data folder. It is written
  when the synthesizer fails, for example when a voice was not downloaded.
- **"Python" errors:** give the full path of `python.exe` in the `python` option.

## Privacy

Answers are turned into sound on your computer and sent nowhere. The sound files are
temporary and deleted after the reading. The mod reads the desktop app's settings file
for its language only.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the code's layout and the tests, and
[CHANGELOG.md](CHANGELOG.md) for the versions.

## License

[MIT](LICENSE). Pocket TTS and its model are not part of this repository: the program
is under MIT, the model under CC BY 4.0, and each voice has
[its own license](https://huggingface.co/kyutai/tts-voices).
