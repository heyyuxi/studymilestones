import unittest
from datetime import date
from unittest.mock import patch
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"adapter"))
import snapshot as s
s.REPO = 'example-owner/example-repo'
s.AUTHOR = 'example-owner'

def commit(ch, when):
    return {"sha":ch*40,"commit":{"committer":{"date":when}}}

class ActivityTests(unittest.TestCase):
    def test_beijing_day_and_dedup(self):
        day=date(2026,12,16)
        rows=[commit("a","2026-12-14T16:30:00Z"),commit("b","2026-12-15T15:59:59Z"),commit("a","2026-12-14T16:30:00Z"),commit("c","2026-12-15T16:00:00Z")]
        a=s.normalize_activity(rows,day)
        by={x["date"]:x for x in a["days"]}
        self.assertEqual(a["start"],"2026-09-21")
        self.assertEqual(by["2026-12-15"]["count"],2)
        self.assertEqual(by["2026-12-15"]["latest_sha"],"b"*40)
        self.assertEqual(by["2026-12-16"]["count"],1)
        self.assertEqual(by["2026-12-14"]["count"],0)
        self.assertEqual(a["total"],3)
        self.assertEqual(a["active_days"],2)
    def test_empty_is_known_zero(self):
        a=s.normalize_activity([],date(2026,12,16))
        self.assertEqual(a["total"],0)
        self.assertEqual(len(a["days"]),87)
        self.assertTrue(all(x["count"]==0 and x["latest_sha"] is None for x in a["days"]))
    def test_bad_sha_is_not_silent_zero(self):
        with self.assertRaises(ValueError):s.normalize_activity([commit("x","2026-12-15T12:00:00Z")],date(2026,12,16))
    def test_outside_dates_excluded(self):
        a=s.normalize_activity([commit("a","2026-09-20T15:00:00Z"),commit("b","2026-12-16T16:00:00Z")],date(2026,12,16))
        self.assertEqual(a["total"],0)
    @patch.object(s,"command",side_effect=[{"default_branch":"main"},[commit("a","2026-12-15T12:00:00Z")]])
    @patch.object(s.shutil,"which",return_value="gh.exe")
    def test_api_repo_author_scope(self,which,command):
        a=s.github_activity(date(2026,12,16))
        self.assertEqual(a["total"],1)
        args=command.call_args_list[1].args[0]
        self.assertIn("repos/example-owner/example-repo/commits",args)
        self.assertIn("author=example-owner",args)
        self.assertIn("sha=main",args)
        self.assertIn("--method",args)
    @patch.object(s,"command",side_effect=[{"default_branch":"main"}]+[[commit("a","2026-12-15T12:00:00Z")]*100]*5)
    @patch.object(s.shutil,"which",return_value="gh.exe")
    def test_pagination_cap_unavailable(self,which,command):
        with self.assertRaises(ValueError):s.github_activity(date(2026,12,16))

if __name__=="__main__":unittest.main()
