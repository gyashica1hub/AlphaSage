"""Helpers for cleaning news headlines, deduplicating snippets, extracting media, and market sentiment."""

from __future__ import annotations

import html
import re
import time
import xml.etree.ElementTree as ET
from urllib.parse import urlparse

# Financial headline phrases (weighted so explicit market moves override generic words like "gainers").
_NEGATIVE_PHRASES = (
    "more losers than gainers",
    "closes in red",
    "close in red",
    "ends in red",
    "end in red",
    "finished in red",
    "slip into red",
    "in the red",
    "deep in red",
    "wipeout",
    "bloodbath",
    "sell-off",
    "selloff",
    "misses estimates",
    "cuts guidance",
    "profit warning",
    "rate hike",
    "hits low",
    "52-week low",
    "record low",
    "all-time low",
    "loses ground",
    "weak opening",
    "weak close",
)

_POSITIVE_PHRASES = (
    "more gainers than losers",
    "closes in green",
    "close in green",
    "ends in green",
    "end in green",
    "in the green",
    "beats estimates",
    "raises guidance",
    "record high",
    "all-time high",
    "52-week high",
    "hits high",
    "strong growth",
    "strong earnings",
    "rate cut",
    "breaks out",
    "bull run",
)

_NEGATIVE_WORDS = {
    "drop", "drops", "dropped", "dropping",
    "tank", "tanks", "tanked", "tanking",
    "shed", "sheds", "shedding",
    "fall", "falls", "falling", "fell",
    "tumble", "tumbles", "tumbled",
    "plunge", "plunges", "plunged",
    "crash", "crashes", "crashed",
    "slump", "slumps", "slumped",
    "slide", "slides", "sliding",
    "slip", "slips", "slipped",
    "sink", "sinks", "sank",
    "bleed", "bleeds", "bleeding",
    "drag", "dragged", "drags",
    "dip", "dips", "dipped",
    "lower", "down", "loser", "losers",
    "bear", "bearish", "loss", "losses",
    "weak", "weakness", "decline", "declines", "declining",
    "downgrade", "downgraded", "fear", "fears",
    "rout", "pressure", "red", "wipeout",
}

_POSITIVE_WORDS = {
    "surge", "surges", "surged", "surging",
    "soar", "soars", "soared", "soaring",
    "rally", "rallies", "rallied",
    "jump", "jumps", "jumped",
    "gain", "gains", "gained",
    "climb", "climbs", "climbed",
    "rebound", "rebounds", "rebounded",
    "recover", "recovers", "recovered", "recovery",
    "rise", "rises", "rising", "rose",
    "higher", "up", "bull", "bullish",
    "outperform", "outperforms", "beat", "beats",
    "upgrade", "upgraded", "boom", "green", "positive",
}

_MEDIA_NS = "{http://search.yahoo.com/mrss/}"
_IMG_SRC_RE = re.compile(r"""<img[^>]+src=["']([^"']+)["']""", re.IGNORECASE)
_ALNUM_RE = re.compile(r"[^a-z0-9]+")

# Tiny in-memory TTL cache so repeated searches feel instant.
_NEWS_CACHE: dict[str, tuple[float, dict]] = {}
_CACHE_TTL_SECONDS = 180


def get_cached_news(key: str) -> dict | None:
    entry = _NEWS_CACHE.get(key)
    if entry and time.monotonic() - entry[0] < _CACHE_TTL_SECONDS:
        return entry[1]
    return None


def set_cached_news(key: str, payload: dict) -> None:
    if len(_NEWS_CACHE) > 40:
        oldest_key = min(_NEWS_CACHE, key=lambda k: _NEWS_CACHE[k][0])
        _NEWS_CACHE.pop(oldest_key, None)
    _NEWS_CACHE[key] = (time.monotonic(), payload)


def strip_html(value: str | None) -> str:
    if not value:
        return ""
    text = re.sub(r"<[^>]+>", " ", html.unescape(value))
    return re.sub(r"\s+", " ", text).strip()


def clean_headline(title: str, source: str | None = None) -> str:
    """Remove trailing publisher suffix like ' - Equitymaster' or ' | BusinessLine'."""
    cleaned = re.sub(r"\s+", " ", html.unescape(title or "")).strip()
    if not cleaned:
        return ""
    if source:
        src = source.strip()
        if src:
            pattern = rf"\s+[\-–—|]\s+{re.escape(src)}\s*$"
            stripped = re.sub(pattern, "", cleaned, flags=re.IGNORECASE).strip()
            if stripped:
                return stripped
    # Fallback: strip trailing ' - Short Publisher' if left side is substantial
    match = re.match(r"^(.{24,}?)\s+[\-–—|]\s+([^|–—-]{2,42})$", cleaned)
    if match:
        return match.group(1).strip()
    return cleaned


def _norm(text: str) -> str:
    return _ALNUM_RE.sub("", text.lower())


def dedupe_description(headline: str, description: str | None, source: str | None = None) -> str | None:
    """Return None when the RSS snippet merely repeats the headline (plus source name)."""
    plain = strip_html(description)
    if not plain:
        return None
    norm_head = _norm(headline)
    norm_desc = _norm(plain)
    norm_src = _norm(source or "")
    if not norm_desc:
        return None
    # Strip trailing publisher name from normalized description before comparing
    trimmed_desc = norm_desc[:-len(norm_src)] if norm_src and norm_desc.endswith(norm_src) else norm_desc
    if trimmed_desc == norm_head or norm_desc == norm_head:
        return None
    if norm_head and trimmed_desc.startswith(norm_head) and len(trimmed_desc) <= len(norm_head) + 18:
        return None
    if norm_head and norm_head in norm_desc and len(trimmed_desc) < len(norm_head) * 1.25:
        return None
    return plain


def classify_market_sentiment(headline: str) -> str:
    """Score financial headline sentiment with market-specific phrases & words."""
    lower = (headline or "").lower()
    if not lower.strip():
        return "Neutral"

    score = 0
    for phrase in _NEGATIVE_PHRASES:
        if phrase in lower:
            score -= 3
    for phrase in _POSITIVE_PHRASES:
        if phrase in lower:
            score += 3

    tokens = re.findall(r"[a-z]+", lower)
    # Count directional words; if a bearish phrase already hit (e.g. "more losers than gainers"),
    # suppress isolated "gainers" inside it from canceling out the penalty.
    suppress_gainers = "more losers than gainers" in lower
    suppress_losers = "more gainers than losers" in lower
    for tok in tokens:
        if tok in _NEGATIVE_WORDS and not (suppress_losers and tok == "losers"):
            score -= 1
        elif tok in _POSITIVE_WORDS and not (suppress_gainers and tok == "gainers"):
            score += 1

    # Detect explicit negative numeric moves like "down 1.03%" or "falls 246"
    if re.search(r"\b(down|lower|fell|drops?|sheds?|tanks?|falls?)\s+\d", lower):
        score -= 2
    if re.search(r"\b(up|higher|jumps?|surges?|gains?|rallies?)\s+\d", lower):
        score += 2

    if score <= -1:
        return "Negative"
    if score >= 1:
        return "Positive"

    # Fallback to TextBlob only when no financial keywords fired
    try:
        from textblob import TextBlob

        polarity = TextBlob(headline).sentiment.polarity
        if polarity >= 0.12:
            return "Positive"
        if polarity <= -0.12:
            return "Negative"
    except ImportError:
        pass
    return "Neutral"


def extract_domain(url: str | None) -> str | None:
    if not url:
        return None
    try:
        host = urlparse(url).netloc.lower().strip()
        if host.startswith("www."):
            host = host[4:]
        return host or None
    except ValueError:
        return None


def favicon_for_domain(domain: str | None) -> str | None:
    if not domain or "news.google.com" in domain:
        return None
    return f"https://www.google.com/s2/favicons?domain={domain}&sz=64"


def extract_rss_thumbnail(item: ET.Element, raw_description: str | None = None) -> str | None:
    """Safely extract thumbnail URL from common RSS media/enclosure tags."""
    for tag in (f"{_MEDIA_NS}content", f"{_MEDIA_NS}thumbnail"):
        node = item.find(tag)
        if node is not None:
            url = (node.attrib.get("url") or "").strip()
            if url.startswith(("https://", "http://")):
                return url
    enclosure = item.find("enclosure")
    if enclosure is not None:
        enc_type = (enclosure.attrib.get("type") or "").lower()
        url = (enclosure.attrib.get("url") or "").strip()
        if url.startswith(("https://", "http://")) and (enc_type.startswith("image/") or re.search(r"\.(jpe?g|png|webp)(\?|$)", url, re.I)):
            return url
    if raw_description:
        match = _IMG_SRC_RE.search(html.unescape(raw_description))
        if match:
            candidate = match.group(1).strip()
            if candidate.startswith(("https://", "http://")):
                return candidate
    return None
