"""Local speech engine. Run the folder: python -I engine --data DIR --session ID COMMAND

Every command but the internal ones prints the session's state as JSON. The
engine holds no interface text: wording and language belong to the mod.
"""

import argparse
import json
import sys
from pathlib import Path
from typing import Any

import installer
import speech_text
from background import launch
from catalog import OWN_CATALOG, Catalog, CatalogError, Language, Voice
from library import Library
from reader import Reader
from store import Store

SETTINGS = {
    "auto": {"on": True, "off": False},
    "interrupt": {"on": True, "off": False},
    "extent": {"full": "full", "opening": "opening"},
    "volume": {"25": 25, "50": 50, "75": 75, "100": 100},
}


def parse_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(prog="engine")
    parser.add_argument("--data", required=True, help="data folder, ~ allowed")
    parser.add_argument("--session", required=True)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("status")
    commands.add_parser("enable")
    commands.add_parser("disable")
    for name, summary in (("choose", "use an installed voice"),
                          ("install", "download a voice, then use it")):
        command = commands.add_parser(name, help=summary)
        command.add_argument("language")
        command.add_argument("voice")
    commands.add_parser("cancel", help="end the download, or forget the failed one")
    setting = commands.add_parser("set")
    setting.add_argument("name", choices=SETTINGS)
    setting.add_argument("value")
    commands.add_parser("speak", help="read the answer on stdin if the session is enabled") \
        .add_argument("--force", action="store_true", help="read it all, even if disabled")
    commands.add_parser("stop").add_argument(
        "--own", action="store_true", help="this session's reading only")
    commands.add_parser("read", help="internal: the detached reading").add_argument("job")
    commands.add_parser("fetch", help="internal: the detached download").add_argument("job")
    return parser.parse_args()


def read_stdin() -> str:
    return sys.stdin.buffer.read().decode("utf-8")


class Engine:
    def __init__(self, data: Path, session: str) -> None:
        self.data = data
        self.session = session
        self.catalog = Catalog(OWN_CATALOG, data / "catalog.json")
        self.library = Library(data, self.catalog)
        self.store = Store(data / "state")

    def find(self, language: str, voice: str) -> tuple[Language, Voice]:
        found = self.catalog.languages[language]
        return found, next(v for v in self.catalog.voices_of(found) if v.id == voice)

    def current(self) -> tuple[Language, Voice] | None:
        """The chosen voice, or None until one that is installed is chosen."""
        settings = self.store.settings()
        language = settings["language"]
        try:
            chosen = self.find(language, settings["voices"].get(language, ""))
        except (KeyError, StopIteration):
            return None
        return chosen if self.library.has_voice(*chosen) else None

    def run(self, arguments: argparse.Namespace) -> None:
        match arguments.command:
            case "enable":
                self.store.enable(self.session, True)
            case "disable":
                self.store.enable(self.session, False)
                self.store.stop_jobs(self.session)
            case "choose":
                language, voice = self.find(arguments.language, arguments.voice)
                self.store.choose(language.id, voice.id)
            case "install":
                installer.start(self.data, self.library, self.store, self.session,
                                *self.find(arguments.language, arguments.voice))
            case "cancel":
                self.store.end_install()
            case "set":
                value = SETTINGS[arguments.name][arguments.value]
                self.store.update_settings(**{arguments.name: value})
            case "speak":
                self.speak(read_stdin(), arguments.force)
            case "stop":
                self.store.stop_jobs(self.session if arguments.own else None)

    def speak(self, text: str, is_forced: bool) -> None:
        if not is_forced:
            if not self.store.is_enabled(self.session):
                return
            if self.store.settings()["extent"] == "opening":
                text = speech_text.opening(text)
        if text.strip() and self.current():
            launch(self.data, self.session, "read", self.store.start_job(self.session), stdin=text)

    def read(self, job: str) -> None:
        text = read_stdin()
        if chosen := self.current():
            language, voice = chosen
            lexicon = self.data / "pronunciation" / f"{language.id}.json"
            Reader(self.library, self.store, self.session, job).read(
                text, language, voice, lexicon)

    def fetch(self, job: str) -> None:
        if install := self.store.install():
            installer.Installer(self.library, self.store, job).run(
                *self.find(install["language"], install["voice"]))

    def describe(self) -> dict[str, Any]:
        """The mod's contract (types/index.d.ts), hence the camelCase keys."""
        settings = self.store.settings()
        current = self.current()
        install = self.store.install()
        return {
            "isEnabled": self.store.is_enabled(self.session),
            "current": current and {"language": current[0].id, "voice": current[1].id},
            "isAuto": settings["auto"],
            "isCutByPrompt": settings["interrupt"],
            "extent": settings["extent"],
            "volume": settings["volume"],
            "languages": [self._describe_language(x) for x in self.catalog.languages.values()],
            "install": install and {
                "language": install["language"],
                "voice": install["voice"],
                "error": install["error"] or (
                    None if installer.is_running(self.store) else "interrupted"),
                "megabytes": max(
                    0, self.library.received_megabytes() - install["alreadyReceived"]),
                "totalMegabytes": install["missing"],
            },
            "stateFolder": self.store.folder.as_posix(),
        }

    def _describe_language(self, language: Language) -> dict[str, Any]:
        return {
            "id": language.id,
            "locale": language.locale,
            "name": language.name,
            "voice": self.store.settings()["voices"].get(language.id),
            "greeting": language.greeting,
            "enabled": language.enabled,
            "megabytes": self.library.missing_megabytes(language),
            "voices": [{
                "id": voice.id,
                "name": voice.name,
                "origin": self.catalog.languages[voice.origin].name,
                "isNative": voice.origin == language.id,
                "isInstalled": self.library.has_voice(language, voice),
                "license": voice.license,
                "source": voice.source,
            } for voice in self.catalog.voices_of(language)],
        }


def main() -> None:
    arguments = parse_arguments()
    try:
        engine = Engine(Path(arguments.data).expanduser().resolve(), arguments.session)
    except CatalogError as error:
        sys.exit(str(error))
    match arguments.command:
        case "read":
            engine.read(arguments.job)
        case "fetch":
            engine.fetch(arguments.job)
        case _:
            engine.run(arguments)
            print(json.dumps(engine.describe()))


if __name__ == "__main__":
    main()
