import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"adapter"))
import snapshot as s
s.REPO = 'example-owner/example-repo'
s.AUTHOR = 'example-owner'
class ContractTests(unittest.TestCase):
    def test_awards(self):
        self.assertEqual([a["unlocked"] for a in s.parse_awards("- [x] First — evidence\n- [ ] Next — not yet")],[True,False])
    def test_bad_awards(self):
        with self.assertRaises(ValueError): s.parse_awards("unexpected")
    def test_duplicate_awards(self):
        with self.assertRaises(ValueError): s.parse_awards("- [x] A — 1\n- [ ] A — 2")
    def test_journal(self):
        self.assertEqual(s.parse_journal("## Session template\n## 2026-12-15 — Day 01: Python")[0]["date"],"2026-12-15")
    def test_unavailable_not_zero(self):
        def fail(): raise RuntimeError()
        self.assertEqual(s.read_source(fail),{"status":"unavailable","fetched_at":None,"data":None})
        self.assertEqual(s.read_source(lambda:[])["data"],[])
    def test_calendar(self):
        e={"id":"one","summary":"Learning | Python","start":{"dateTime":"2026-12-16T02:00:00Z"},"end":{"dateTime":"2026-12-16T04:30:00Z"},"description":"Week 01\nhttps://docs.google.com/document/d/abc/edit"}
        rows=s.normalize_events([e,e,{**e,"id":"two","status":"cancelled"},{**e,"id":"three","summary":"Other"}])
        self.assertEqual(len(rows),1)
        self.assertIn("T10:00:00+08:00",rows[0]["start"])
        self.assertEqual(rows[0]["material_url"],"https://docs.google.com/document/d/abc/edit")
    def test_invalid_event(self):
        e={"id":"bad","summary":"Learning | Python","start":{"dateTime":"2026-12-16T04:30:00Z"},"end":{"dateTime":"2026-12-16T02:00:00Z"}}
        with self.assertRaises(ValueError): s.normalize_events([e])
if __name__=="__main__": unittest.main()
