"""python tests/test_engine.py : text, catalog and state, with no sound and no network."""

import json
import sys
import tempfile
import unittest
import wave
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "engine"))

from catalog import OWN_CATALOG, Catalog, CatalogError
from library import Library
from reader import set_volume
from speech_text import clean, opening, split
from store import Store


class FolderTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)


class TextTest(unittest.TestCase):
    def test_clean_drops_what_cannot_be_read(self):
        text = ("## Titre\n**Gras** et `code`, [lien](http://x.y)\n```\nx = 1\n```\n"
                "| a | b |\n\u25b6 C:\\a\\b\\fin.txt")
        self.assertEqual(clean(text, {}).split(), "Titre Gras et code, lien fin.txt".split())

    def test_clean_applies_the_lexicon_to_whole_words(self):
        self.assertEqual(clean("3 Go, Gogo", {"Go": "gigas"}), "3 gigas, Gogo")

    def test_first_chunk_is_one_sentence(self):
        self.assertEqual(split("Un. Deux. Trois", 280), ["Un.", "Deux. Trois."])

    def test_opening_skips_titles_code_and_tables(self):
        self.assertEqual(opening("## Titre\n\n```\nx\n```\n\n| a |\n\nLe fond.\n\nSuite"), "Le fond.")


class CatalogTest(FolderTest):
    def test_every_language_is_complete(self):
        catalog = Catalog(OWN_CATALOG)
        for language in catalog.languages.values():
            self.assertIn("{voice}", language.greeting)
            self.assertEqual(catalog.voices_of(language)[0].origin, language.id)
        for voice in catalog.voices.values():
            self.assertTrue(voice.source.startswith("https://"))

    def test_a_community_language_brings_its_own_voices(self):
        own = self.folder / "catalog.json"
        own.write_text(json.dumps({
            "languages": [{"id": "breton", "locale": "br", "name": "Brezhoneg", "greeting": "{voice}",
                           "enabled": "ok", "config": "hf://a/b/breton.yaml"}],
            "voices": [{"id": "nolwenn", "name": "Nolwenn", "origin": "breton",
                        "license": "CC0", "source": "https://x.y", "audio": "hf://a/b/n.wav"}],
        }), encoding="utf-8")
        catalog = Catalog(OWN_CATALOG, own)
        names = {language: [v.id for v in catalog.voices_of(catalog.languages[language])]
                 for language in ("breton", "french")}
        self.assertEqual(names["breton"], ["nolwenn"])
        self.assertNotIn("nolwenn", names["french"])


    def test_a_wrong_catalog_is_named(self):
        own = self.folder / "catalog.json"
        own.write_text('{"languages": [{"id": "x"}]}')
        with self.assertRaisesRegex(CatalogError, "catalog.json"):
            Catalog(OWN_CATALOG, own)


class LibraryTest(FolderTest):
    def test_a_voice_needs_the_synthesizer_its_model_and_itself(self):
        catalog = Catalog(OWN_CATALOG)
        library = Library(self.folder, catalog)
        french = catalog.languages["french"]
        estelle, paul = catalog.voices["estelle"], catalog.voices["paul"]
        files = self.folder / "model/hub/any/snapshots/1/languages/french"
        for file in (library.synthesizer, files / "model.safetensors",
                     files / "embeddings/paul.safetensors"):
            self.assertFalse(library.has_voice(french, paul))
            file.parent.mkdir(parents=True, exist_ok=True)
            file.touch()
        self.assertTrue(library.has_voice(french, paul))
        self.assertFalse(library.has_voice(french, estelle))
        self.assertLess(library.missing_megabytes(french),
                        library.missing_megabytes(catalog.languages["german"]))


class StoreTest(FolderTest):
    def setUp(self):
        super().setUp()
        self.store = Store(self.folder)

    def test_a_session_choice_wins_over_auto(self):
        self.assertFalse(self.store.is_enabled("a"))
        self.store.update_settings(auto=True)
        self.store.enable("a", False)
        self.assertFalse(self.store.is_enabled("a"))
        self.assertTrue(self.store.is_enabled("b"))

    def test_each_language_keeps_its_voice(self):
        self.store.choose("french", "paul")
        self.store.choose("english", "alba")
        self.assertEqual(self.store.settings()["voices"], {"french": "paul", "english": "alba"})

    def test_the_settings_of_version_1_0_keep_their_voice(self):
        (self.folder / "settings.json").write_text('{"voice": "paul", "auto": true}')
        self.assertEqual(self.store.settings()["language"], "french")
        self.assertEqual(self.store.settings()["voices"], {"french": "paul"})

    def test_a_new_reading_ends_the_others(self):
        first = self.store.start_job("a")
        second = self.store.start_job("b")
        self.assertFalse(self.store.is_current("a", first))
        self.store.end_job("b", "another")
        self.assertTrue(self.store.is_current("b", second))

    def test_a_cancelled_download_cannot_report_a_failure(self):
        job = self.store.start_install("german", "juergen", 0, 225)
        self.store.end_install()
        self.store.fail_install(job, "cut")
        self.assertIsNone(self.store.install())


class VolumeTest(FolderTest):
    def test_the_volume_scales_the_samples(self):
        sound = self.folder / "a.wav"
        with wave.open(str(sound), "wb") as wav:
            wav.setparams((1, 2, 24000, 0, "NONE", ""))
            wav.writeframes((1000).to_bytes(2, "little", signed=True))
        set_volume(sound, 50)
        with wave.open(str(sound)) as wav:
            self.assertEqual(int.from_bytes(wav.readframes(1), "little", signed=True), 500)


if __name__ == "__main__":
    unittest.main()
