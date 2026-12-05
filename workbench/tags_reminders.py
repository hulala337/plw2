"""Modular Sticky-Note Tags, Natural-Language / Recurring Reminders & Slacking Heuristics."""
from __future__ import annotations

import re
from datetime import datetime, timedelta

DEFAULT_SLACKING_KEYWORDS = [
    "bilibili", "哔哩", "douyin", "抖音", "youtube", "netflix", "iqiyi", "爱奇艺",
    "youku", "优酷", "weibo", "微博", "xiaohongshu", "小红书", "zhihu", "知乎",
    "tieba", "reddit", "twitch", "huya", "douyu", "steam.exe", "epicgames",
    "genshin", "starrail", "valorant", "league of legends", "dota2", "netease cloud music",
    "cloudmusic.exe", "qqmusic.exe", "spotify.exe",
]

STICKER_SLOTS: list[tuple[float, float, float]] = [
    (46.0, 15.5, -3.2),
    (58.5, 15.0, 2.6),
    (71.0, 16.0, -2.2),
    (83.0, 17.5, 3.0),
    (46.5, 28.5, 2.4),
    (59.5, 28.0, -2.8),
    (72.5, 29.0, 2.0),
    (84.0, 30.5, -2.5),
    (36.0, 16.0, -3.0),
    (84.5, 43.0, 2.6),
]

ALLOWED_TAG_COLORS = {"yellow", "pink", "mint", "sky", "lavender"}
ALLOWED_REPEAT_RULES = {"once", "daily", "weekdays"}

_CN_NUM = {
    "零": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4, "五": 5,
    "六": 6, "七": 7, "八": 8, "九": 9, "十": 10, "十一": 11, "十二": 12,
    "十五": 15, "二十": 20, "三十": 30, "四十五": 45,
}


def _to_int(token: str) -> int | None:
    token = token.strip()
    if token.isdigit():
        return int(token)
    return _CN_NUM.get(token)


def parse_reminder_schedule(
    raw_text: str,
    seconds_from_now: int | None = None,
    minutes_from_now: int | None = None,
    time_hm: str | None = None,
    repeat_rule: str = "once",
    now_dt: datetime | None = None,
) -> tuple[str, datetime, str]:
    """Parse natural-language Chinese time & recurrence expressions from reminder text.

    Returns (cleaned_text, target_datetime, normalized_repeat_rule).
    """
    now = now_dt or datetime.now()
    txt = (raw_text or "").strip()
    rep = (repeat_rule or "once").strip().lower()
    if rep not in ALLOWED_REPEAT_RULES:
        rep = "once"

    # 1. Detect recurrence prefix in text (e.g. "每天 09:30 晨会", "工作日 18:00 日报")
    m_rep = re.match(r"^(每天|每日|每个?工作日|工作日)\s*", txt)
    if m_rep:
        prefix = m_rep.group(1)
        rep = "weekdays" if "工作日" in prefix else "daily"
        txt = txt[m_rep.end():].strip()

    # 2. Explicit API fields take precedence when provided alongside clean text,
    #    UNLESS only default fallback was used and text contains an explicit natural time!
    has_explicit_time = bool(seconds_from_now is not None or time_hm)

    if not has_explicit_time:
        # Pattern A: "半小时后..." / "一个半小时后..."
        m_half = re.match(r"^(半个?小时|30分钟)后\s*(.*)$", txt)
        if m_half:
            rest = m_half.group(2).strip() or txt
            return rest, now + timedelta(minutes=30), rep

        # Pattern B: "<N>秒/分钟/小时后 <事项>"
        m_rel = re.match(r"^(\d+|[一二两三四五六七八九十]+)\s*(秒钟?|分钟?|分|小时|个小时)后\s*(.*)$", txt)
        if m_rel:
            val = _to_int(m_rel.group(1))
            unit = m_rel.group(2)
            rest = m_rel.group(3).strip() or txt
            if val and val > 0:
                if unit.startswith("秒"):
                    return rest, now + timedelta(seconds=min(86400, val)), rep
                if "小时" in unit:
                    return rest, now + timedelta(minutes=min(1440, val * 60)), rep
                return rest, now + timedelta(minutes=min(1440, val)), rep

        # Pattern C: "(早上|上午|中午|下午|傍晚|晚上|今晚)? HH(:MM|点半|点XX分?) <事项>"
        m_abs = re.match(
            r"^(早上|上午|中午|下午|傍晚|晚上|今晚)?\s*(\d{1,2}|[一二两三四五六七八九十]{1,2})\s*(?:[:：](\d{1,2})|点(?:(半)|(\d{1,2}|[一二三四五六七八九十]{1,2})分?)?)\s*(.*)$",
            txt,
        )
        if m_abs:
            meridiem = m_abs.group(1) or ""
            hh = _to_int(m_abs.group(2))
            mm_colon = m_abs.group(3)
            is_half = m_abs.group(4)
            mm_cn = m_abs.group(5)
            rest = m_abs.group(6).strip() or txt
            if hh is not None:
                mm = 0
                if mm_colon is not None:
                    mm = int(mm_colon)
                elif is_half:
                    mm = 30
                elif mm_cn:
                    mm = _to_int(mm_cn) or 0

                if meridiem in {"下午", "傍晚", "晚上", "今晚"} and hh < 12:
                    hh += 12
                elif meridiem == "中午" and hh < 11:
                    hh += 12
                if 0 <= hh <= 23 and 0 <= mm <= 59:
                    target = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
                    if target <= now:
                        target += timedelta(days=1)
                    target = adjust_for_weekday(target, rep)
                    return rest, target, rep

    # 3. Standard explicit parameters
    if seconds_from_now is not None:
        target = now + timedelta(seconds=int(seconds_from_now))
    elif time_hm:
        parts = time_hm.strip().split(":")
        if len(parts) < 2:
            raise ValueError("invalid HH:MM")
        hh, mm = int(parts[0]), int(parts[1])
        if not (0 <= hh <= 23 and 0 <= mm <= 59):
            raise ValueError("HH:MM out of range")
        target = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
        if target <= now:
            target += timedelta(days=1)
        target = adjust_for_weekday(target, rep)
    elif minutes_from_now is not None:
        target = now + timedelta(minutes=int(minutes_from_now))
    else:
        target = now + timedelta(minutes=15)

    return (txt or raw_text.strip()), target, rep


def adjust_for_weekday(dt: datetime, repeat_rule: str) -> datetime:
    if repeat_rule == "weekdays":
        while dt.weekday() >= 5:  # 5 = Saturday, 6 = Sunday
            dt += timedelta(days=1)
    return dt


def next_recurring_remind_at(current_remind_iso: str, repeat_rule: str, now_dt: datetime | None = None) -> str | None:
    """Compute the next ISO timestamp for a recurring ('daily' or 'weekdays') reminder."""
    if repeat_rule not in {"daily", "weekdays"}:
        return None
    now = now_dt or datetime.now()
    try:
        base = datetime.fromisoformat(current_remind_iso)
    except Exception:
        base = now
    nxt = base.replace(year=now.year, month=now.month, day=now.day)
    while nxt <= now:
        nxt += timedelta(days=1)
    nxt = adjust_for_weekday(nxt, repeat_rule)
    return nxt.isoformat(timespec="seconds")
