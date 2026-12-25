"""Unit tests for news headline cleaning, deduplication, and financial sentiment."""

import xml.etree.ElementTree as ET

from src.news_utils import (
    classify_market_sentiment,
    clean_headline,
    dedupe_description,
    extract_rss_thumbnail,
)


def test_clean_headline_strips_trailing_source() -> None:
    raw = "Sensex Today Tanks 786 Points | Nifty Below 25,300 - Equitymaster"
    assert clean_headline(raw, "Equitymaster") == "Sensex Today Tanks 786 Points | Nifty Below 25,300"


def test_dedupe_description_drops_repeated_headline() -> None:
    headline = "Sensex Today Tanks 786 Points | Nifty Below 25,300"
    dup = "Sensex Today Tanks 786 Points | Nifty Below 25,300 Equitymaster"
    assert dedupe_description(headline, dup, "Equitymaster") is None
    unique = "Foreign institutional investors sold equities worth ₹3,200 crore on Tuesday."
    assert dedupe_description(headline, unique, "Equitymaster") == unique


def test_market_sentiment_handles_bearish_and_bullish_headlines() -> None:
    bearish = "Stock Market Today Live, December 24: Sensex drops 786 points, Nifty sheds 246; broader market sees more losers than gainers"
    assert classify_market_sentiment(bearish) == "Negative"
    assert classify_market_sentiment("Sensex Today Tanks 786 Points | 2 Reasons Why Indian Share Markets Are Falling") == "Negative"
    assert classify_market_sentiment("Markets close in red; Sensex down 786 points, Nifty below 25,300") == "Negative"
    assert classify_market_sentiment("India stocks lower at close of trade; Nifty 50 down 1.03%") == "Negative"
    assert classify_market_sentiment("Nifty surges to record high as IT and banking stocks rally") == "Positive"
    assert classify_market_sentiment("RBI announces quarterly schedule for monetary policy review") == "Neutral"


def test_extract_rss_thumbnail_from_media_content() -> None:
    xml = """<item xmlns:media="http://search.yahoo.com/mrss/">
      <title>Sample</title>
      <media:content url="https://cdn.example.com/thumb.jpg" medium="image" />
    </item>"""
    item = ET.fromstring(xml)
    assert extract_rss_thumbnail(item) == "https://cdn.example.com/thumb.jpg"
