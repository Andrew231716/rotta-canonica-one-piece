"""Static validation for the Straw Hat combat-technique archive."""
from __future__ import annotations
import json
import re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

def test_crew_technique_catalog_integrity():
    source = (ROOT / "crew-techniques.js").read_text()
    match = re.search(r"const CREW_TECHNIQUES = (\[[\s\S]*?\]);", source)
    assert match, "catalog array missing"
    moves = json.loads(match.group(1))
    crew = {"luffy", "zoro", "nami", "usopp", "sanji", "chopper", "robin", "franky", "brook", "jinbe"}
    assert {m["characterId"] for m in moves} == crew
    assert len({m["id"] for m in moves}) == len(moves)
    assert all(m.get("name") and m.get("description") and m.get("category") for m in moves)
    assert all(isinstance(m.get("unlockAt"), int) and 1 <= m["unlockAt"] <= 1155 for m in moves)
    assert all(m.get("firstEpisode") is None or 1 <= m["firstEpisode"] <= 1155 for m in moves)
    assert all(m.get("source", "").startswith("https://") for m in moves)
    assert all(sum(m["characterId"] == character for m in moves) >= 3 for character in crew)

def test_techniques_are_integrated_and_cached_offline():
    index = (ROOT / "index.html").read_text()
    sw = (ROOT / "service-worker.js").read_text()
    features = (ROOT / "features.js").read_text()
    test_file = (ROOT / "tests" / "test_characters.py").read_text()
    assert "crew-techniques.js" in index and "crew-techniques.css" in index
    assert "crew-techniques.js" in sw and "crew-techniques.css" in sw
    assert "crewTechniquesPanel(c)" in features
    assert "crew-technique-detail" in features
    assert "crew-techniques.js" in test_file
