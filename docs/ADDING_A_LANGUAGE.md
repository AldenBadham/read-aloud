# Adding a language

The languages and voices of the settings come from
[`engine/catalog.json`](../engine/catalog.json). Two cases:

## Pocket TTS speaks it

When [Pocket TTS](https://github.com/kyutai-labs/pocket-tts) gains a language, add one
entry to `languages`, plus its native voices to `voices`. No code changes.

```json
{
  "languages": [
    { "id": "polish", "locale": "pl", "name": "Polski", "greeting": "Cześć, tu {voice}.", "enabled": "Głos jest włączony w tej sesji." }
  ],
  "voices": [
    { "id": "ola", "name": "Ola", "origin": "polish", "license": "CC0", "source": "https://example.org/ola" }
  ]
}
```

| Field | Meaning |
| --- | --- |
| language `id` | what `pocket-tts generate --language` takes |
| `locale` | its ISO code: the settings first open on the app's language |
| `name` | the language's own name for itself |
| `greeting`, `enabled` | what a voice says when chosen, and when turned on; `{voice}` is its name |
| voice `id` | what `pocket-tts generate --voice` takes |
| `origin` | the speaker's language; in another one, the settings announce an accent |
| `license` | as its author states it, or `null` when none is stated |
| `source` | the page where that license can be checked |

To try it, or to keep it for yourself, put the same content in
`~/.claude/read-aloud/catalog.json`: it is added to the mod's own and survives updates.
Open a new session to see it. If the file is written wrong, the bar says what is wrong in
place of the controls: correct it, then click **Try again**.
To share it, open a pull request on `engine/catalog.json`.

## Pocket TTS does not speak it yet

Someone has to train a model first. Pocket TTS explains how in its
[training guide](https://github.com/kyutai-labs/pocket-tts/blob/main/training/README.md),
and lists the results under
[models trained by the community](https://github.com/kyutai-labs/pocket-tts#models-trained-by-the-community).

Such a model takes two more fields:

- on the language, `config`: the model's YAML file, as `hf://<owner>/<repository>/<file>.yaml`;
- on each voice, `audio`: the recording to imitate, as `hf://…/<file>.wav`. Ready-made
  voices only work with Pocket TTS's own models.

**Not tried yet:** no community model was published when this was written. If you use
one, please report how it goes in an issue.

## Licenses

- Write the license the author states; never guess one. `null` is an honest answer.
- Add a voice only with its speaker's consent. Pocket TTS
  [forbids](https://huggingface.co/kyutai/pocket-tts) imitating someone without it.
- Voices are never copied into this repository: each person downloads them from the author.
