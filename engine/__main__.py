"""Local speech engine. Run the folder: python -I engine --data DIR --session ID COMMAND

Every command but read prints the session's state as JSON. The engine holds no
text meant for a person: wording and language belong to the mod.
"""

import argparse
import json
import sys
from pathlib import Path
from typing import Any

import reader
from config import Config, Paths, load_config
from store import Store


def parse_arguments(config: Config) -> argparse.Namespace:
    parser = argparse.ArgumentParser(prog="engine")
    parser.add_argument("--data", required=True, help="data folder, ~ allowed")
    parser.add_argument("--session", required=True)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("status")
    commands.add_parser("enable")
    commands.add_parser("disable")
    commands.add_parser("voice").add_argument("id", choices=config.voice_ids)
    commands.add_parser("auto").add_argument("value", choices=["on", "off"])
    commands.add_parser("speak", help="read the text on stdin if the session is enabled") \
        .add_argument("--force", action="store_true", help="read it even if disabled")
    commands.add_parser("stop").add_argument(
        "--own", action="store_true", help="this session's reading only")
    commands.add_parser("read", help="internal: the detached reading").add_argument("job")
    return parser.parse_args()


def read_stdin() -> str:
    return sys.stdin.buffer.read().decode("utf-8")


def run(arguments: argparse.Namespace, paths: Paths, store: Store) -> None:
    session = arguments.session
    match arguments.command:
        case "enable":
            store.update_session(session, enabled=True)
        case "disable":
            store.update_session(session, enabled=False)
            store.stop_jobs(session)
        case "voice":
            store.update_session(session, voice=arguments.id)
            store.update_settings(voice=arguments.id)
        case "auto":
            store.update_settings(auto=arguments.value == "on")
        case "speak":
            text = read_stdin()
            if text.strip() and (arguments.force or store.is_enabled(session)):
                reader.launch(paths, store, session, text)
        case "stop":
            store.stop_jobs(session if arguments.own else None)


def describe(config: Config, paths: Paths, store: Store, session: str) -> dict[str, Any]:
    """The mod's contract (types/index.d.ts), hence the camelCase keys."""
    return {
        "isEnabled": store.is_enabled(session),
        "voice": store.voice(session),
        "isAuto": store.settings()["auto"],
        "voices": config.voices,
        "speechLanguage": config.speech_language,
        "stateFolder": paths.state.as_posix(),
    }


def main() -> None:
    config = load_config()
    arguments = parse_arguments(config)
    paths = Paths(Path(arguments.data).expanduser().resolve())
    store = Store(paths.state, config.voice_ids)
    if arguments.command == "read":
        reader.Reader(config, paths, store, arguments.session, arguments.job).read(read_stdin())
        return
    run(arguments, paths, store)
    print(json.dumps(describe(config, paths, store, arguments.session)))


if __name__ == "__main__":
    main()
