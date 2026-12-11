"""Unit tests for scripts/youtube_stats.py and scripts/youtube_upload.py.

Run: mise exec -- python -m unittest scripts/test_youtube_scripts.py
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
ROOT = SCRIPTS_DIR.parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import youtube_stats  # noqa: E402
import youtube_upload  # noqa: E402


class TestYoutubeStats(unittest.TestCase):
    def test_chunked_batches_of_fifty(self) -> None:
        ids = [f"v{i}" for i in range(89)]
        batches = youtube_stats.chunked(ids)
        self.assertEqual([len(b) for b in batches], [50, 39])
        self.assertEqual([x for b in batches for x in b], ids)

    def test_is_due_two_days(self) -> None:
        self.assertTrue(youtube_stats.is_due("2026-12-09", "2026-12-11"))
        self.assertFalse(youtube_stats.is_due("2026-12-10", "2026-12-11"))
        self.assertTrue(youtube_stats.is_due("2026-12-10", "2026-12-12"))
        self.assertFalse(youtube_stats.is_due("", "2026-12-12"))

    def test_update_numbers_preserves_studio_fields_and_formatting(self) -> None:
        for rel in (
            "content/shorts/css/grid-center-a-div/short.json",
            "content/shorts/python/dq-mutable-default/short.json",
        ):
            original = (ROOT / rel).read_text(encoding="utf-8")
            inserted_text, inserted_nums = youtube_stats.update_numbers_text(original, "2026-12-11", 52)
            self.assertEqual(inserted_nums, {"on": "2026-12-11", "views": 52})
            self.assertEqual(json.loads(inserted_text)["numbers"], {"on": "2026-12-11", "views": 52})
            # Ensure rest of JSON didn't change
            a = json.loads(original)
            b = json.loads(inserted_text)
            b.pop("numbers")
            self.assertEqual(a, b)

            # Simulate manually recorded Studio fields, then run --write update again
            with_studio = inserted_text.replace(
                '{"on": "2026-12-11", "views": 52}',
                '{"on": "2026-12-11", "views": 52, "viewedPct": 63.4, "avgSeconds": 41.2}',
            )
            updated_text, updated_nums = youtube_stats.update_numbers_text(with_studio, "2026-12-13", 128)
            self.assertEqual(
                updated_nums,
                {"on": "2026-12-13", "views": 128, "viewedPct": 63.4, "avgSeconds": 41.2},
            )
            self.assertEqual(json.loads(updated_text)["numbers"], updated_nums)

    def test_apply_write_dry_run_and_write(self) -> None:
        src = ROOT / "content/shorts/css/grid-center-a-div/short.json"
        with tempfile.TemporaryDirectory() as tmp:
            copy = Path(tmp) / "short.json"
            copy.write_text(src.read_text(encoding="utf-8"), encoding="utf-8", newline="\n")
            shorts = [{"name": "grid-center-a-div", "video": "vWdi4rjFjX8", "published": "2026-12-09", "path": copy}]
            stats = {"vWdi4rjFjX8": {"views": 99}}

            dry = youtube_stats.apply_write(shorts, stats, "2026-12-11", dry_run=True)
            self.assertEqual(len(dry), 1)
            self.assertNotIn("numbers", json.loads(copy.read_text(encoding="utf-8")))

            wrote = youtube_stats.apply_write(shorts, stats, "2026-12-11", dry_run=False)
            self.assertEqual(len(wrote), 1)
            self.assertEqual(json.loads(copy.read_text(encoding="utf-8"))["numbers"], {"on": "2026-12-11", "views": 99})

    def test_build_report_escapes_pipes_and_counts_stuck(self) -> None:
        channel = {"snippet": {"title": "Dunder Quest", "customUrl": "@dunderquest"}, "statistics": {"subscriberCount": "4", "viewCount": "100", "videoCount": "2"}}
        topics = {"shell": {"name": "the Unix shell", "word": "Shell"}}
        games = {"shell": {"key": "shell", "name": "Yes, Shell!", "topic": "shell", "trailer_id": "", "playlist": "Yes, Shell!"}}
        shorts = [
            {"name": "shell-a", "topic": "shell", "game": "shell", "level": "beginner", "title": "Count (sort | uniq -c)", "video": "vid1", "published": "2026-12-10"},
            {"name": "shell-b", "topic": "shell", "game": "shell", "level": "advanced", "title": "Zero view", "video": "vid2", "published": "2026-12-10"},
        ]
        video_stats = {
            "vid1": {"views": 309, "likes": 5, "comments": 0, "privacyStatus": "public"},
            "vid2": {"views": 0, "likes": 0, "comments": 0, "privacyStatus": "public"},
        }
        md = youtube_stats.build_report("2026-12-11", channel, shorts, games, topics, video_stats)
        self.assertIn("Count (sort \\| uniq -c)", md)
        self.assertIn("**At 0 views:** 1 / 2", md)
        self.assertIn("**Stuck near 0 (< 10 views):** 1 / 2", md)
        self.assertIn("not uploaded yet", md)


class TestYoutubeUploadPublishAt(unittest.TestCase):
    def test_parse_publish_at(self) -> None:
        now = datetime(2026, 12, 11, 12, 0, 0, tzinfo=timezone.utc)
        self.assertEqual(youtube_upload.parse_publish_at("2026-12-20T15:00:00Z", now=now), "2026-12-20T15:00:00Z")
        for bad in ("2026-12-20", "2026-12-20T15:00:00+00:00", "2026-02-30T15:00:00Z", "2026-12-10T15:00:00Z"):
            with self.assertRaises(SystemExit):
                youtube_upload.parse_publish_at(bad, now=now)

    def test_cli_dry_run_rejects_public_with_publish_at(self) -> None:
        res = subprocess.run(
            [sys.executable, str(SCRIPTS_DIR / "youtube_upload.py"), "grid-center-a-div", "--dry-run", "--privacy", "public", "--publish-at", "2099-01-01T15:00:00Z"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertNotEqual(res.returncode, 0)
        self.assertIn("--publish-at requires private visibility", res.stderr)


if __name__ == "__main__":
    unittest.main()
