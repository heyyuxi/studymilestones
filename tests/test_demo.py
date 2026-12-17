import json, sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"adapter"))
import demo
class DemoTests(unittest.TestCase):
    def test_fixture_matches_generator(self):
        self.assertEqual(json.loads((ROOT/"adapter/demo.json").read_text(encoding='utf-8')),demo.snapshot())
    def test_offline_and_fictional(self):
        d=demo.snapshot()
        self.assertEqual(d["mode"],"demo")
        self.assertFalse(d["workspace"]["available"])
        self.assertIsNone(d["tutor_url"])
        self.assertTrue(all(x["material_url"] is None and x["event_url"] is None for x in d["sources"]["calendar"]["data"]))
        self.assertTrue(all(x["latest_sha"] is None for x in d["sources"]["activity"]["data"]["days"]))
    def test_activity_totals(self):
        a=demo.snapshot()["sources"]["activity"]["data"]
        self.assertEqual(a["total"],sum(x["count"] for x in a["days"]))
        self.assertEqual(a["active_days"],sum(x["count"]>0 for x in a["days"]))
    def test_html_embeds_fixture(self):
        html=(ROOT/"frontend/index.html").read_text(encoding='utf-8')
        embedded=html.split('id="snapshot">',1)[1].split("</script>",1)[0]
        self.assertEqual(json.loads(embedded),demo.snapshot())
