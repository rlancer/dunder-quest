"""Fetch live YouTube view, like and comment stats for all public Shorts and
trailers on @dunderquest through the YouTube Data API v3, and print a Markdown
breakdown.

    mise exec -- python scripts/youtube_stats.py
    mise exec -- python scripts/youtube_stats.py --write
    mise exec -- python scripts/youtube_stats.py --write --dry-run
    mise exec -- python scripts/youtube_stats.py --today 2026-12-12

Reuses the OAuth credentials and @dunderquest channel check from
scripts/youtube_upload.py (~/.config/dunder-quest/ or $DQ_YOUTUBE_DIR).
Credentials are never printed.

With --write, updates "numbers" ("on" and "views") in short.json for public
Shorts that are due their numbers (published 2 or more days ago, matching
scripts/status.ts), while keeping any existing "viewedPct" or "avgSeconds"
recorded from YouTube Studio.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import statistics
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import youtube_upload  # noqa: E402

ROOT = youtube_upload.ROOT
BATCH_SIZE = 50
NUMBERS_AFTER_DAYS = 2
STUCK_THRESHOLD = 10  # < 10 views = stuck near 0
LEVEL_ORDER = ("beginner", "intermediate", "advanced")
LEVEL_LABELS = {
    "beginner": "Beginner",
    "intermediate": "Intermediate",
    "advanced": "Advanced",
}


def chunked(items: list[str], size: int = BATCH_SIZE) -> list[list[str]]:
    return [items[i : i + size] for i in range(0, len(items), size)]


def load_topics() -> dict[str, dict[str, str]]:
    path = ROOT / "content" / "topics.json"
    return json.loads(path.read_text(encoding="utf-8"))


def load_games() -> dict[str, dict]:
    games: dict[str, dict] = {}
    for path in sorted((ROOT / "games").glob("*/game.json")):
        key = path.parent.name
        data = json.loads(path.read_text(encoding="utf-8"))
        trailer = data.get("trailer", {})
        games[key] = {
            "key": key,
            "name": data.get("name", key),
            "topic": data.get("topic", ""),
            "trailer_id": trailer.get("youtube", ""),
            "playlist": trailer.get("playlist", ""),
        }
    return games


def load_shorts() -> list[dict]:
    shorts: list[dict] = []
    for path in sorted((ROOT / "content" / "shorts").glob("*/*/short.json")):
        topic = path.parent.parent.name
        name = path.parent.name
        data = json.loads(path.read_text(encoding="utf-8"))
        yt = data.get("youtube", {})
        shorts.append(
            {
                "name": name,
                "topic": topic,
                "game": data.get("game", ""),
                "level": data.get("level", ""),
                "title": data.get("title") or yt.get("title", name),
                "yt_title": yt.get("title", ""),
                "video": yt.get("video", ""),
                "published": yt.get("published", ""),
                "numbers": data.get("numbers"),
                "path": path,
            }
        )
    return shorts


def is_due(published: str, today: str, after_days: int = NUMBERS_AFTER_DAYS) -> bool:
    if not published:
        return False
    return (dt.date.fromisoformat(today) - dt.date.fromisoformat(published)).days >= after_days


def _skip_ws(text: str, pos: int) -> int:
    while pos < len(text) and text[pos] in " \t\r\n":
        pos += 1
    return pos


def _scan_string(text: str, pos: int) -> int:
    assert text[pos] == '"'
    pos += 1
    while pos < len(text):
        ch = text[pos]
        if ch == "\\":
            pos += 2
            continue
        if ch == '"':
            return pos + 1
        pos += 1
    raise ValueError("Unterminated JSON string")


def _scan_value(text: str, pos: int) -> int:
    pos = _skip_ws(text, pos)
    ch = text[pos]
    if ch == '"':
        return _scan_string(text, pos)
    if ch in "{[":
        close = "}" if ch == "{" else "]"
        depth = 0
        while pos < len(text):
            c = text[pos]
            if c == '"':
                pos = _scan_string(text, pos)
                continue
            if c == ch:
                depth += 1
            elif c == close:
                depth -= 1
                if depth == 0:
                    return pos + 1
            pos += 1
        raise ValueError("Unterminated JSON container")
    while pos < len(text) and text[pos] not in ",}] \t\r\n":
        pos += 1
    return pos


def _top_level_key_spans(text: str) -> dict[str, tuple[int, int]]:
    """Return {key: (value_start, value_end)} for top-level JSON object keys."""
    pos = _skip_ws(text, 0)
    if pos >= len(text) or text[pos] != "{":
        raise ValueError("Expected top-level JSON object")
    pos = _skip_ws(text, pos + 1)
    spans: dict[str, tuple[int, int]] = {}
    while pos < len(text) and text[pos] != "}":
        if text[pos] != '"':
            raise ValueError(f"Expected JSON key at offset {pos}")
        key_end = _scan_string(text, pos)
        key = json.loads(text[pos:key_end])
        pos = _skip_ws(text, key_end)
        if pos >= len(text) or text[pos] != ":":
            raise ValueError(f"Expected ':' after key {key!r} at offset {pos}")
        val_start = _skip_ws(text, pos + 1)
        val_end = _scan_value(text, val_start)
        spans[key] = (val_start, val_end)
        pos = _skip_ws(text, val_end)
        if pos < len(text) and text[pos] == ",":
            pos = _skip_ws(text, pos + 1)
    return spans


def merge_numbers(existing: dict | None, today: str, views: int) -> dict:
    """Update on and views while preserving Studio fields like viewedPct and avgSeconds."""
    merged: dict = {"on": today, "views": int(views)}
    if isinstance(existing, dict):
        for k, v in existing.items():
            if k not in ("on", "views"):
                merged[k] = v
    return merged


def update_numbers_text(text: str, today: str, views: int) -> tuple[str, dict]:
    """Update or insert top-level 'numbers' in short.json without reformatting the file."""
    data = json.loads(text)
    updated = merge_numbers(data.get("numbers"), today, views)
    encoded = json.dumps(updated, ensure_ascii=False)
    spans = _top_level_key_spans(text)

    if "numbers" in spans:
        start, end = spans["numbers"]
        new_text = text[:start] + encoded + text[end:]
    else:
        anchor_key = "youtube" if "youtube" in spans else next(reversed(spans))
        _, anchor_end = spans[anchor_key]
        after = _skip_ws(text, anchor_end)
        indent = "  "
        if after < len(text) and text[after] == ",":
            insert_at = after + 1
            new_text = text[:insert_at] + f'\n{indent}"numbers": {encoded},' + text[insert_at:]
        else:
            new_text = text[:anchor_end] + f',\n{indent}"numbers": {encoded}' + text[anchor_end:]

    parsed = json.loads(new_text)
    if parsed.get("numbers") != updated:
        raise ValueError("Updated JSON failed round-trip check")
    return new_text, updated


def youtube_readonly():
    from googleapiclient.discovery import build

    yt = build("youtube", "v3", credentials=youtube_upload.credentials())
    mine = yt.channels().list(part="snippet,statistics", mine=True).execute().get("items", [])
    handle = mine[0]["snippet"].get("customUrl", "") if mine else ""
    if handle.lower() != youtube_upload.CHANNEL:
        sys.exit(
            f"Signed in to {handle or 'no channel'}, not {youtube_upload.CHANNEL}. "
            f"Delete {youtube_upload.TOKEN} and sign in again, choosing {youtube_upload.CHANNEL}."
        )
    return yt, mine[0]


def fetch_videos(yt, video_ids: list[str]) -> dict[str, dict]:
    """Fetch snippet, statistics, and status for video IDs in batches of 50."""
    out: dict[str, dict] = {}
    unique_ids = list(dict.fromkeys(v for v in video_ids if v))
    for batch in chunked(unique_ids, BATCH_SIZE):
        res = yt.videos().list(part="snippet,statistics,status", id=",".join(batch)).execute()
        for item in res.get("items", []):
            stats = item.get("statistics", {})
            snippet = item.get("snippet", {})
            status = item.get("status", {})
            out[item["id"]] = {
                "id": item["id"],
                "title": snippet.get("title", ""),
                "publishedAt": snippet.get("publishedAt", ""),
                "privacyStatus": status.get("privacyStatus", ""),
                "views": int(stats.get("viewCount", 0)),
                "likes": int(stats.get("likeCount", 0)) if "likeCount" in stats else None,
                "comments": int(stats.get("commentCount", 0)) if "commentCount" in stats else None,
            }
    return out


def _fmt_int(n: int | None) -> str:
    return "—" if n is None else f"{n:,}"


def _md_cell(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ")


def _count(n: int, word: str) -> str:
    return f"{n:,} {word}{'' if n == 1 else 's'}"


def _stats_summary(rows: list[dict]) -> dict:
    views = [r["views"] for r in rows]
    likes = [r["likes"] or 0 for r in rows]
    comments = [r["comments"] or 0 for r in rows]
    return {
        "count": len(rows),
        "total_views": sum(views),
        "avg_views": (sum(views) / len(views)) if views else 0.0,
        "median_views": statistics.median(views) if views else 0.0,
        "max_views": max(views) if views else 0,
        "total_likes": sum(likes),
        "total_comments": sum(comments),
        "zero_views": sum(1 for v in views if v == 0),
        "stuck_near_zero": sum(1 for v in views if v < STUCK_THRESHOLD),
    }


def build_report(
    today: str,
    channel: dict,
    shorts: list[dict],
    games: dict[str, dict],
    topics: dict[str, dict[str, str]],
    video_stats: dict[str, dict],
    write_results: list[dict] | None = None,
    dry_run: bool = False,
) -> str:
    ch_snip = channel.get("snippet", {})
    ch_stat = channel.get("statistics", {})
    subs = "hidden" if ch_stat.get("hiddenSubscriberCount") else _fmt_int(int(ch_stat.get("subscriberCount", 0)))
    ch_views = _fmt_int(int(ch_stat.get("viewCount", 0)))
    ch_videos = _fmt_int(int(ch_stat.get("videoCount", 0)))

    short_rows: list[dict] = []
    missing_shorts: list[str] = []
    for s in shorts:
        if not s["video"]:
            continue
        vs = video_stats.get(s["video"])
        if not vs:
            missing_shorts.append(f"{s['name']} ({s['video']})")
            continue
        short_rows.append({**s, **vs, "short_title": s["title"]})

    trailer_rows: list[dict] = []
    no_trailer_games: list[dict] = []
    missing_trailers: list[str] = []
    for g in games.values():
        vid = g["trailer_id"]
        if not vid:
            no_trailer_games.append(g)
            continue
        vs = video_stats.get(vid)
        if not vs:
            missing_trailers.append(f"{g['name']} ({vid})")
            continue
        trailer_rows.append({**g, **vs})

    s_all = _stats_summary(short_rows)
    t_all = _stats_summary(trailer_rows)

    pub_counts: dict[str, list[dict]] = {}
    for r in short_rows:
        pub_counts.setdefault(r["published"] or "unknown", []).append(r)

    lines: list[str] = [
        f"# @dunderquest YouTube Stats ({today})",
        "",
        "## Channel & Overall Summary",
        "",
        f"- **Channel:** {ch_snip.get('title', 'Dunder Quest')} ({ch_snip.get('customUrl', '@dunderquest')}) — {subs} subscribers, {ch_views} total channel views, {ch_videos} public channel videos",
        f"- **Shorts:** {s_all['count']} fetched ({len(shorts)} in repo) — **{s_all['total_views']:,} views**, {_count(s_all['total_likes'], 'like')}, {_count(s_all['total_comments'], 'comment')} (avg {s_all['avg_views']:.1f}, median {s_all['median_views']:.1f}, range 0–{s_all['max_views']:,})",
        f"- **Trailers:** {t_all['count']} fetched ({len(no_trailer_games)} game without trailer ID: {', '.join(g['name'] for g in no_trailer_games) or 'none'}) — **{t_all['total_views']:,} views**, {_count(t_all['total_likes'], 'like')}, {_count(t_all['total_comments'], 'comment')}",
    ]
    if missing_shorts:
        lines.append(f"- **Missing from API response (Shorts):** {', '.join(missing_shorts)}")
    if missing_trailers:
        lines.append(f"- **Missing from API response (Trailers):** {', '.join(missing_trailers)}")

    # Burst / zero-view analysis
    buckets = [
        ("0 views", lambda v: v == 0),
        ("1–9 views", lambda v: 1 <= v <= 9),
        ("10–99 views", lambda v: 10 <= v <= 99),
        ("100–999 views", lambda v: 100 <= v <= 999),
        ("1,000+ views", lambda v: v >= 1000),
    ]
    lines.extend([
        "",
        "## Shorts Distribution & Upload-Burst Throttle Check",
        "",
        f"- **At 0 views:** {s_all['zero_views']} / {s_all['count']} ({(100 * s_all['zero_views'] / s_all['count']) if s_all['count'] else 0:.1f}%)",
        f"- **Stuck near 0 (< {STUCK_THRESHOLD} views):** {s_all['stuck_near_zero']} / {s_all['count']} ({(100 * s_all['stuck_near_zero'] / s_all['count']) if s_all['count'] else 0:.1f}%)",
        "",
        "| View bucket | Shorts | Share |",
        "| --- | ---: | ---: |",
    ])
    for label, pred in buckets:
        n = sum(1 for r in short_rows if pred(r["views"]))
        pct = (100 * n / s_all["count"]) if s_all["count"] else 0.0
        lines.append(f"| {label} | {n} | {pct:.1f}% |")

    lines.extend([
        "",
        "| Published date | Shorts | Total views | Avg views | Median | At 0 views | < 10 views |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ])
    for pub_day in sorted(pub_counts):
        sum_day = _stats_summary(pub_counts[pub_day])
        lines.append(
            f"| {pub_day} | {sum_day['count']} | {sum_day['total_views']:,} | {sum_day['avg_views']:.1f} | "
            f"{sum_day['median_views']:.1f} | {sum_day['zero_views']} | {sum_day['stuck_near_zero']} |"
        )

    # Top 15 Shorts by views
    top15 = sorted(
        short_rows,
        key=lambda r: (-r["views"], -(r["likes"] or 0), -(r["comments"] or 0), r["name"]),
    )[:15]
    lines.extend([
        "",
        "## Top 15 Shorts by Views",
        "",
        "| # | Short | Topic | Level | Published | Views | Likes | Comments |",
        "| ---: | --- | --- | --- | --- | ---: | ---: | ---: |",
    ])
    for idx, r in enumerate(top15, 1):
        topic_word = topics.get(r["topic"], {}).get("word", r["topic"])
        lvl = LEVEL_LABELS.get(r["level"], r["level"] or "—")
        lines.append(
            f"| {idx} | [`{r['name']}`](https://www.youtube.com/shorts/{r['video']}) — {_md_cell(r['short_title'])} | "
            f"{_md_cell(topic_word)} | {lvl} | {r['published']} | {r['views']:,} | {_fmt_int(r['likes'])} | {_fmt_int(r['comments'])} |"
        )

    # Views by topic
    by_topic: dict[str, list[dict]] = {}
    for r in short_rows:
        by_topic.setdefault(r["topic"], []).append(r)
    topic_summaries = []
    for t_key in list(topics.keys()) + [k for k in by_topic if k not in topics]:
        rows = by_topic.get(t_key, [])
        if not rows:
            continue
        topic_summaries.append((topics.get(t_key, {}).get("word", t_key), _stats_summary(rows)))
    topic_summaries.sort(key=lambda item: (-item[1]["total_views"], -item[1]["max_views"], item[0]))

    lines.extend([
        "",
        "## Views by Topic",
        "",
        "| Topic | Shorts | Total views | Avg views | Median | Max | Likes | Comments | 0 views | < 10 views |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ])
    for label, st in topic_summaries:
        lines.append(
            f"| {label} | {st['count']} | {st['total_views']:,} | {st['avg_views']:.1f} | {st['median_views']:.1f} | "
            f"{st['max_views']:,} | {st['total_likes']:,} | {st['total_comments']:,} | {st['zero_views']} | {st['stuck_near_zero']} |"
        )

    # Views by skill level
    by_level: dict[str, list[dict]] = {}
    for r in short_rows:
        by_level.setdefault(r["level"] or "untagged", []).append(r)
    lines.extend([
        "",
        "## Views by Skill Level",
        "",
        "| Level | Shorts | Total views | Avg views | Median | Max | Likes | Comments | 0 views | < 10 views |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ])
    for lvl in list(LEVEL_ORDER) + [k for k in by_level if k not in LEVEL_ORDER]:
        rows = by_level.get(lvl, [])
        if not rows:
            continue
        st = _stats_summary(rows)
        lines.append(
            f"| {LEVEL_LABELS.get(lvl, lvl)} | {st['count']} | {st['total_views']:,} | {st['avg_views']:.1f} | "
            f"{st['median_views']:.1f} | {st['max_views']:,} | {st['total_likes']:,} | {st['total_comments']:,} | "
            f"{st['zero_views']} | {st['stuck_near_zero']} |"
        )

    # Trailer views
    trailer_rows_sorted = sorted(
        trailer_rows,
        key=lambda r: (-r["views"], -(r["likes"] or 0), r["name"]),
    )
    lines.extend([
        "",
        "## Trailer Views",
        "",
        "| Game | Topic | Trailer | Visibility | Views | Likes | Comments |",
        "| --- | --- | --- | --- | ---: | ---: | ---: |",
    ])
    for r in trailer_rows_sorted:
        topic_word = topics.get(r["topic"], {}).get("word", r["topic"])
        lines.append(
            f"| {_md_cell(r['name'])} | {_md_cell(topic_word)} | [{r['trailer_id']}](https://www.youtube.com/watch?v={r['trailer_id']}) | "
            f"{r['privacyStatus'] or '—'} | {r['views']:,} | {_fmt_int(r['likes'])} | {_fmt_int(r['comments'])} |"
        )
    for g in no_trailer_games:
        topic_word = topics.get(g["topic"], {}).get("word", g["topic"])
        lines.append(f"| {_md_cell(g['name'])} | {_md_cell(topic_word)} | not uploaded yet | — | — | — | — |")

    # Due numbers summary
    due = [r for r in short_rows if is_due(r["published"], today)]
    lines.extend([
        "",
        f"## Shorts Due Their Numbers (published >= {NUMBERS_AFTER_DAYS} days as of {today})",
        "",
        f"- **Due count:** {len(due)} / {len(short_rows)}",
    ])
    if write_results is not None:
        verb = "Would update (dry-run)" if dry_run else "Updated"
        lines.append(f"- **{verb}:** {len(write_results)} `short.json` file(s)")
        for item in write_results:
            lines.append(f"  - `{item['name']}`: `{json.dumps(item['numbers'])}`")
    elif due:
        due_list = ", ".join(f"`{r['name']}`" for r in due[:15])
        suffix = f" (and {len(due) - 15} more)" if len(due) > 15 else ""
        lines.append(f"- **Ready for `--write`:** {due_list}{suffix}")
    else:
        lines.append("- None due yet.")

    return "\n".join(lines) + "\n"


def apply_write(
    shorts: list[dict],
    video_stats: dict[str, dict],
    today: str,
    dry_run: bool = False,
) -> list[dict]:
    results: list[dict] = []
    for s in shorts:
        vid = s["video"]
        if not vid or not is_due(s["published"], today):
            continue
        vs = video_stats.get(vid)
        if not vs:
            continue
        text = s["path"].read_text(encoding="utf-8")
        new_text, updated = update_numbers_text(text, today, vs["views"])
        if not dry_run and new_text != text:
            s["path"].write_text(new_text, encoding="utf-8", newline="\n")
        results.append({"name": s["name"], "path": s["path"], "numbers": updated})
    return results


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--write", action="store_true",
                    help="update numbers (on, views) in short.json for Shorts due their numbers, preserving viewedPct and avgSeconds")
    ap.add_argument("--dry-run", action="store_true",
                    help="with --write, report which short.json files would change without writing them")
    ap.add_argument("--today", default=dt.date.today().isoformat(),
                    help="override date YYYY-MM-DD used for due-number checks and numbers.on")
    args = ap.parse_args()

    try:
        dt.date.fromisoformat(args.today)
    except ValueError:
        sys.exit(f"Invalid --today date {args.today!r}: expected YYYY-MM-DD")

    topics = load_topics()
    games = load_games()
    shorts = load_shorts()

    all_ids = [s["video"] for s in shorts if s["video"]] + [g["trailer_id"] for g in games.values() if g["trailer_id"]]
    yt, channel = youtube_readonly()
    video_stats = fetch_videos(yt, all_ids)

    write_results = None
    if args.write:
        write_results = apply_write(shorts, video_stats, args.today, dry_run=args.dry_run)

    print(build_report(args.today, channel, shorts, games, topics, video_stats, write_results, args.dry_run), end="")


if __name__ == "__main__":
    main()
