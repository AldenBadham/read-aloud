"""python tests/test_engine.py : text and state, with no sound."""

import sys
import tempfile
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "engine"))

from speech_text import clean, split
from store import Store


class TextTest(unittest.TestCase):
    def test_clean_drops_what_cannot_be_read(self):
        text = "## Titre\n**Gras** et `code`, [lien](http://x.y)\n```\nx = 1\n```\n| a | b |\n\u25b6 C:\\a\\b\\fin.txt"
        self.assertEqual(clean(text, {}).split(), "Titre Gras et code, lien fin.txt".split())

    def test_clean_applies_the_lexicon_to_whole_words(self):
        self.assertEqual(clean("3 Go, Gogo", {"Go": "gigas"}), "3 gigas, Gogo")

    def test_first_chunk_is_one_sentence(self):
        self.assertEqual(split("Un. Deux. Trois", 280), ["Un.", "Deux. Trois."])


class StoreTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.store = Store(Path(folder.name), ["estelle", "paul"])

    def test_a_session_choice_wins_over_auto(self):
        self.assertFalse(self.store.is_enabled("a"))
        self.store.update_settings(auto=True)
        self.store.update_session("a", enabled=False)
        self.assertFalse(self.store.is_enabled("a"))
        self.assertTrue(self.store.is_enabled("b"))

    def test_an_unknown_voice_falls_back(self):
        self.store.update_session("a", voice="gone")
        self.assertEqual(self.store.voice("a"), "estelle")

    def test_a_new_reading_ends_the_others(self):
        first = self.store.start_job("a")
        second = self.store.start_job("b")
        self.assertFalse(self.store.is_current("a", first))
        self.store.end_job("b", "another")
        self.assertTrue(self.store.is_current("b", second))


if __name__ == "__main__":
    unittest.main()
