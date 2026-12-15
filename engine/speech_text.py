"""Turns a Markdown answer into short chunks that read well aloud."""

import re


def clean(text: str, lexicon: dict[str, str]) -> str:
    """Drops what cannot be read aloud: code, tables, links, formatting."""
    text = re.sub(r"```.*?(```|\Z)", "\n", text, flags=re.S)
    text = re.sub(r"^\s*\|.*$", "", text, flags=re.M)
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"https?://\S+", "", text)
    text = re.sub(r"<[^>\n]+>", "", text)
    # Paths: keep the last element only.
    text = re.sub(r"(?:[A-Za-z]:|~)?[\\/](?:[\w.\-]+[\\/])+([\w.\-]*)", r"\1", text)
    text = re.sub(r"^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+", "", text, flags=re.M)
    text = re.sub(r"^\s*[-*_]{3,}\s*$", "", text, flags=re.M)
    text = re.sub(r"[*`]|~~", "", text).replace("_", " ")
    # Emoji, arrows and symbols.
    text = re.sub("[\U0001F000-\U0001FAFF\u2190-\u2BFF\uFE0E\uFE0F]", "", text)
    text = text.replace("\u2019", "'").replace("\u2014", ",").replace("\u2013", "-")
    for word, spoken in lexicon.items():
        text = re.sub(rf"(?<!\w){re.escape(word)}(?!\w)", lambda _: spoken, text)
    return text


def split(text: str, chunk_size: int) -> list[str]:
    """Splits into chunks. The first is one sentence, so that sound starts early."""
    chunks = []
    for line in text.splitlines():
        line = re.sub(r"\s+", " ", line).strip()
        if not re.search(r"\w", line):
            continue
        if line[-1] not in ".!?:;":
            line += "."
        current = ""
        for sentence in re.split(r"(?<=[.!?;:])\s+", line):
            if current and (not chunks or len(current) + len(sentence) > chunk_size):
                chunks.append(current)
                current = ""
            current = f"{current} {sentence}".strip()
        chunks.append(current)
    return chunks


def opening(text: str) -> str:
    """The first paragraph that says something, before any formatting is dropped."""
    for paragraph in re.split(r"\n\s*\n", text):
        if not paragraph.lstrip().startswith(("#", "```", "|")) and \
                re.search(r"\w", clean(paragraph, {})):
            return paragraph
    return text
