# read-aloud

A mod for Claude Code that reads Claude's answers aloud in the desktop app, with a
voice that runs on your computer ([Pocket TTS](https://github.com/kyutai-labs/pocket-tts)).
It never uses tokens, and reading never uses the network. Windows only.

It speaks English, French, German, Spanish, Italian, Portuguese and Dutch; you can
[add a language](docs/ADDING_A_LANGUAGE.md). The interface is in English or French, as
the desktop app.

## Use

An answer is read when its turn ends, if the voice is on and the session is on
screen. The bar above the prompt:

| Place | Control | Role |
| --- | --- | --- |
| left | 🔊 / 🔇 | voice on or off in this session |
| middle | ▶ | play, or replay, the last message, even with the voice off |
| middle | 🔁 / ⊘ | auto on or off: the voice is on by default in every session, unless turned off there |
| middle | ■ | stop; dimmed while nothing is read |
| right | voice's name ⚙ | the settings |

The same from the keyboard: `/read-aloud on|off|play|stop|auto|settings`.

## Settings

All but "in this session" are shared by every session:

- **Voice:** the one in use comes first. **Change voice** lists those of a language:
  those on this computer are used at once, the others show the size of their download.
  Each shows its license.
- **Reading:** whether this session is read, whether every session is by default,
  whether sending a message cuts the reading, how much is read (all of the answer or
  its first paragraph; ▶ always reads it whole), and the volume.

Not in the settings: `pronunciation/<language>.json`, in the data folder, maps a
written word to the way it is said. For instance `pronunciation/french.json` with
`{ "PR": "pé erre" }`.

## Setup

Needs Windows, the Claude desktop app and Python 3.10 or later (`python` on the `PATH`).

1. Install the mod:

   ```powershell
   claude plugin install read-aloud --marketplace AldenBadham/read-aloud
   ```

   In the desktop app: **+** next to the prompt box, **Plugins**, **Add marketplace**
   with `AldenBadham/read-aloud`, then **Add plugin**.

2. In a new session, click **Choose a voice** above the prompt, and pick one. The mod
   downloads the synthesizer (8 MB), the language's model (219 MB) and the voice (6 MB).
   It then introduces itself, and is turned on in that session; elsewhere, click 🔇, or 🔁
   for every session. Each other voice of the language takes 6 MB.

## Options

| Option | Default | Role |
| --- | --- | --- |
| `python` | `python` | command or path of Python |
| `dataFolder` | `~/.claude/read-aloud` | synthesizer, models, voices, pronunciation lists and settings |

To remove everything that was downloaded, delete the data folder.

## Troubleshooting

- **No bar:** start a new session; a mod loads with the session.
- **Nothing is heard:** look at `state/error.log` in the data folder. It is written
  when the synthesizer fails.
- **A download fails:** the settings show the reason. **Try again** resumes with what is missing.
- **"The voice is unavailable":** the reason follows. If it is about Python, give the full path of `python.exe` in the `python` option.

## Privacy

Answers are turned into sound on your computer and sent nowhere. The sound files are
temporary and deleted after the reading. The network is used only for the downloads you
click: from GitHub for the synthesizer, checked against its known SHA-256, and from
Hugging Face for the models and voices. The mod reads the desktop app's settings file for
its language only.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the code's layout and the tests, and
[CHANGELOG.md](CHANGELOG.md) for the versions.

## Licenses

This mod is under [MIT](LICENSE). It contains neither Pocket TTS nor any voice: they are
downloaded from their authors, under their own terms.

| What | License |
| --- | --- |
| Pocket TTS, the program | MIT |
| Its models | CC BY 4.0, with [forbidden uses](https://huggingface.co/kyutai/pocket-tts), such as imitating someone without their consent |
| Most voices | CC BY 4.0 or CC0 |
| Cosette and Jean | CC BY-NC 4.0: **no commercial use** |
| Daan, Giovanni, Juergen, Lola and Rafael | **none stated** by their authors: check before any use beyond your own |

The settings show each voice's license, with a link to its source, and warn before
downloading one that is non-commercial or has none stated. If you publish sound
made with a CC BY voice, you have to credit its author.
