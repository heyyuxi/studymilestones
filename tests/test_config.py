import json, tempfile, unittest, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"adapter"))
import snapshot as s
class ConfigTests(unittest.TestCase):
    def test_example_config(self):
        s.configure(ROOT/"config.example.json")
        self.assertEqual(s.REPO,"example-owner/example-repo")
        self.assertEqual(s.AUTHOR,"example-owner")
    def test_invalid_config_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"config.json"
            p.write_text(json.dumps({"github_repo":"bad"}),encoding="utf-8")
            with self.assertRaises(ValueError):s.configure(p)
