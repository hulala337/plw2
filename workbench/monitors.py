"""Multi-monitor hardware introspection and cross-display cursor distance calibration.

Solves heterogeneous multi-monitor mouse distance tracking on Windows:
1. Queries per-monitor effective DPI scaling (`MDT_EFFECTIVE_DPI`), raw panel PPI (`MDT_RAW_DPI`),
   and physical panel dimensions (`HORZSIZE` / `VERTSIZE` mm via `GetDeviceCaps`).
2. Eliminates cross-monitor boundary coordinate warp spikes (e.g. 4K <-> 1080p proportional Y-mapping
   or dead-zone gaps between offset displays) by decomposing cross-screen steps per monitor.
3. Normalizes `cursor_distance_px` to consistent 96-DPI logical pixels across mixed-scaling screens,
   while simultaneously computing real-world physical cursor travel (`cursor_distance_m`, in meters)
   from each monitor's true panel PPI.
4. Suppresses sleep/wake, lock-screen, touch, and `SetCursorPos` instantaneous teleports.
"""
from __future__ import annotations

import math
import os
from contextlib import suppress

DEFAULT_DPI = 96.0
METERS_PER_INCH = 0.0254


def _query_monitor_dpi_win32(hmonitor: int) -> tuple[int, float]:
    """Return `(effective_dpi, raw_dpi)` via `shcore.GetDpiForMonitor` when available."""
    eff_dpi = 96
    raw_dpi = 0.0
    if os.name != "nt" or not hmonitor:
        return eff_dpi, raw_dpi
    with suppress(Exception):
        import ctypes

        shcore = ctypes.windll.shcore
        dx = ctypes.c_uint(0)
        dy = ctypes.c_uint(0)
        # MDT_EFFECTIVE_DPI = 0
        if shcore.GetDpiForMonitor(ctypes.c_void_p(hmonitor), 0, ctypes.byref(dx), ctypes.byref(dy)) == 0:
            if 48 <= dx.value <= 480:
                eff_dpi = int(dx.value)
        rx = ctypes.c_uint(0)
        ry = ctypes.c_uint(0)
        # MDT_RAW_DPI = 2 (physical panel PPI from EDID)
        if shcore.GetDpiForMonitor(ctypes.c_void_p(hmonitor), 2, ctypes.byref(rx), ctypes.byref(ry)) == 0:
            if 48 <= rx.value <= 500 and 48 <= ry.value <= 500:
                raw_dpi = (float(rx.value) + float(ry.value)) * 0.5
    return eff_dpi, raw_dpi


def _query_device_physical_mm(device_name: str) -> tuple[int | None, int | None]:
    """Query physical active panel dimensions in millimeters via GDI `GetDeviceCaps`."""
    if os.name != "nt" or not device_name:
        return None, None
    with suppress(Exception):
        import ctypes

        gdi32 = ctypes.windll.gdi32
        hdc = gdi32.CreateDCW(None, str(device_name), None, None)
        if hdc:
            try:
                # HORZSIZE = 4 (mm), VERTSIZE = 6 (mm)
                w_mm = int(gdi32.GetDeviceCaps(hdc, 4))
                h_mm = int(gdi32.GetDeviceCaps(hdc, 6))
                if 80 <= w_mm <= 3000 and 60 <= h_mm <= 3000:
                    return w_mm, h_mm
            finally:
                gdi32.DeleteDC(hdc)
    return None, None


def normalize_monitor_spec(raw: dict, index_fallback: int = 0) -> dict:
    """Ensure a monitor dict carries complete DPI, PPI, and logical dimension metadata."""
    left = int(raw.get("left", 0))
    top = int(raw.get("top", 0))
    right = int(raw.get("right", left + int(raw.get("width", 1920))))
    bottom = int(raw.get("bottom", top + int(raw.get("height", 1080))))
    width = max(1, right - left)
    height = max(1, bottom - top)

    eff_dpi = int(raw.get("effective_dpi") or raw.get("dpi") or 96)
    eff_dpi = max(48, min(480, eff_dpi))
    scale = round(eff_dpi / DEFAULT_DPI, 3)

    w_mm = raw.get("physical_width_mm")
    h_mm = raw.get("physical_height_mm")
    raw_dpi = float(raw.get("raw_dpi") or 0.0)
    edid_ppi = 0.0
    if isinstance(w_mm, (int, float)) and isinstance(h_mm, (int, float)) and w_mm >= 80 and h_mm >= 60:
        px_diag = math.hypot(width, height)
        in_diag = math.hypot(float(w_mm), float(h_mm)) / 25.4
        if in_diag > 1.0:
            edid_ppi = px_diag / in_diag

    ppi = float(raw.get("ppi") or 0.0)
    if ppi <= 0.0:
        if 48.0 <= raw_dpi <= 450.0:
            ppi = raw_dpi
        elif 48.0 <= edid_ppi <= 450.0:
            ppi = edid_ppi
        else:
            ppi = float(eff_dpi)
    ppi = round(max(50.0, min(450.0, ppi)), 2)

    return {
        "index": int(raw.get("index", index_fallback)),
        "name": str(raw.get("name") or f"DISPLAY_{index_fallback + 1}"),
        "primary": bool(raw.get("primary", left == 0 and top == 0)),
        "left": left,
        "top": top,
        "right": right,
        "bottom": bottom,
        "width": width,
        "height": height,
        "effective_dpi": eff_dpi,
        "scale_factor": scale,
        "ppi": ppi,
        "physical_width_mm": int(w_mm) if isinstance(w_mm, (int, float)) and w_mm > 0 else None,
        "physical_height_mm": int(h_mm) if isinstance(h_mm, (int, float)) and h_mm > 0 else None,
        "logical_width": max(1, round(width * DEFAULT_DPI / eff_dpi)),
        "logical_height": max(1, round(height * DEFAULT_DPI / eff_dpi)),
    }


def enumerate_monitors_win32(wapi=None) -> list[dict]:
    """Enumerate all active Windows monitors with per-monitor DPI scaling and physical PPI."""
    monitors: list[dict] = []
    try:
        _wapi = wapi
        if _wapi is None:
            if os.name != "nt":
                return monitors
            import win32api as _wapi

        for index, (handle, _hdc, rect) in enumerate(_wapi.EnumDisplayMonitors()):
            left, top, right, bottom = map(int, rect)
            hmon_int = int(handle) if handle else 0
            dev_name = f"DISPLAY_{index + 1}"
            is_primary = left == 0 and top == 0
            with suppress(Exception):
                info = _wapi.GetMonitorInfo(handle)
                if isinstance(info, dict):
                    dev_name = str(info.get("Device") or dev_name)
                    is_primary = bool(info.get("Flags", 0) & 1)
            eff_dpi, raw_dpi = _query_monitor_dpi_win32(hmon_int)
            w_mm, h_mm = _query_device_physical_mm(dev_name)
            monitors.append(
                normalize_monitor_spec(
                    {
                        "index": index,
                        "name": dev_name,
                        "primary": is_primary,
                        "left": left,
                        "top": top,
                        "right": right,
                        "bottom": bottom,
                        "effective_dpi": eff_dpi,
                        "raw_dpi": raw_dpi,
                        "physical_width_mm": w_mm,
                        "physical_height_mm": h_mm,
                    },
                    index_fallback=index,
                )
            )
    except Exception:
        monitors = []
    return monitors


def find_monitor_at(monitors: list[dict], x: int, y: int, edge_Grace_px: int = 4) -> dict | None:
    """Locate the monitor containing `(x, y)` (with small edge tolerance for seam rounding)."""
    for m in monitors:
        if m["left"] <= x < m["right"] and m["top"] <= y < m["bottom"]:
            return m
    if edge_Grace_px > 0 and monitors:
        best: dict | None = None
        best_d2 = (edge_Grace_px + 1) ** 2
        for m in monitors:
            cx = min(max(x, m["left"]), m["right"] - 1)
            cy = min(max(y, m["top"]), m["bottom"] - 1)
            d2 = (x - cx) ** 2 + (y - cy) ** 2
            if d2 <= edge_Grace_px**2 and d2 < best_d2:
                best = m
                best_d2 = d2
        return best
    return None


def monitor_rect_tuple(mon: dict | None) -> tuple[int, int, int, int] | None:
    if mon is None:
        return None
    return (int(mon["left"]), int(mon["top"]), int(mon["right"]), int(mon["bottom"]))


def _decompose_cross_monitor_step(
    x0: int,
    y0: int,
    mon_a: dict,
    x1: int,
    y1: int,
    mon_b: dict,
) -> tuple[float, float]:
    """Compute `(logical_px, physical_m)` across `mon_a -> mon_b` without seam-warp inflation."""
    la, ta, ra, ba = mon_a["left"], mon_a["top"], mon_a["right"], mon_a["bottom"]
    lb, tb, rb, bb = mon_b["left"], mon_b["top"], mon_b["right"], mon_b["bottom"]
    wa, ha = max(1.0, float(ra - la)), max(1.0, float(ba - ta))
    wb, hb = max(1.0, float(rb - lb)), max(1.0, float(bb - tb))

    scale_a = DEFAULT_DPI / max(48.0, float(mon_a.get("effective_dpi", 96)))
    scale_b = DEFAULT_DPI / max(48.0, float(mon_b.get("effective_dpi", 96)))
    avg_scale = 0.5 * (scale_a + scale_b)

    ppi_a = max(50.0, float(mon_a.get("ppi", 96.0)))
    ppi_b = max(50.0, float(mon_b.get("ppi", 96.0)))
    avg_ppi = 0.5 * (ppi_a + ppi_b)

    horiz_right = ra <= lb + 8
    horiz_left = rb <= la + 8
    vert_down = ba <= tb + 8
    vert_up = bb <= ta + 8

    if (horiz_right or horiz_left) and not (vert_down or vert_up):
        if horiz_right:
            perp_a = max(0.0, float(ra - 1 - x0))
            perp_b = max(0.0, float(x1 - lb))
        else:
            perp_a = max(0.0, float(x0 - la))
            perp_b = max(0.0, float(rb - 1 - x1))

        ua = (float(y0) - ta) / ha
        ub = (float(y1) - tb) / hb
        du = abs(ub - ua)
        min_log_h = min(ha * scale_a, hb * scale_b)
        # Immune to BOTH Win11 proportional Y-warp (du ~ 0) AND direct raw-Y seam crossing (y1 ~ y0)
        tang_log = min(abs(float(y1 - y0)) * avg_scale, du * min_log_h)
        perp_log = perp_a * scale_a + perp_b * scale_b + 1.0
        logical_px = math.hypot(perp_log, tang_log)

        min_phys_h_in = min(ha / ppi_a, hb / ppi_b)
        tang_in = min(abs(float(y1 - y0)) / avg_ppi, du * min_phys_h_in)
        perp_in = (perp_a / ppi_a) + (perp_b / ppi_b) + (1.0 / avg_ppi)
        physical_m = math.hypot(perp_in, tang_in) * METERS_PER_INCH
        return logical_px, physical_m

    if (vert_down or vert_up) and not (horiz_right or horiz_left):
        if vert_down:
            perp_a = max(0.0, float(ba - 1 - y0))
            perp_b = max(0.0, float(y1 - tb))
        else:
            perp_a = max(0.0, float(y0 - ta))
            perp_b = max(0.0, float(bb - 1 - y1))

        ua = (float(x0) - la) / wa
        ub = (float(x1) - lb) / wb
        du = abs(ub - ua)
        min_log_w = min(wa * scale_a, wb * scale_b)
        tang_log = min(abs(float(x1 - x0)) * avg_scale, du * min_log_w)
        perp_log = perp_a * scale_a + perp_b * scale_b + 1.0
        logical_px = math.hypot(perp_log, tang_log)

        min_phys_w_in = min(wa / ppi_a, wb / ppi_b)
        tang_in = min(abs(float(x1 - x0)) / avg_ppi, du * min_phys_w_in)
        perp_in = (perp_a / ppi_a) + (perp_b / ppi_b) + (1.0 / avg_ppi)
        physical_m = math.hypot(perp_in, tang_in) * METERS_PER_INCH
        return logical_px, physical_m

    # Diagonal corner crossing or overlapping/mirrored monitors: measure inside-edge segments
    exit_ax = min(max(x1, la), ra - 1)
    exit_ay = min(max(y1, ta), ba - 1)
    entry_bx = min(max(x0, lb), rb - 1)
    entry_by = min(max(y0, tb), bb - 1)
    seg_a = math.hypot(exit_ax - x0, exit_ay - y0)
    seg_b = math.hypot(x1 - entry_bx, y1 - entry_by)
    logical_px = seg_a * scale_a + seg_b * scale_b + 1.0
    physical_m = ((seg_a / ppi_a) + (seg_b / ppi_b) + (1.0 / avg_ppi)) * METERS_PER_INCH
    return logical_px, physical_m


def calibrate_cursor_step(
    prev_xy: tuple[int, int] | None,
    prev_mon: dict | None,
    prev_ts: float,
    cur_xy: tuple[int, int],
    cur_mon: dict | None,
    cur_ts: float,
    idle_reset_sec: float = 1.5,
) -> tuple[float, float, int]:
    """Return `(logical_px_delta, physical_m_delta, monitor_switches_delta)` for one cursor move."""
    if prev_xy is None:
        return 0.0, 0.0, 0

    x0, y0 = int(prev_xy[0]), int(prev_xy[1])
    x1, y1 = int(cur_xy[0]), int(cur_xy[1])
    if x0 == x1 and y0 == y1:
        return 0.0, 0.0, 0

    rect_a = monitor_rect_tuple(prev_mon)
    rect_b = monitor_rect_tuple(cur_mon)
    switched = 1 if (rect_a is not None and rect_b is not None and rect_a != rect_b) else 0

    dt = max(0.0, cur_ts - prev_ts) if (prev_ts > 0.0 and cur_ts > 0.0) else 0.032
    raw_dist = math.hypot(x1 - x0, y1 - y0)
    if not math.isfinite(raw_dist) or raw_dist <= 0.0:
        return 0.0, 0.0, switched

    # Guard against stale `last_xy` after sleep/wake, lock-screen, KVM switch, or touch tap
    if prev_ts > 0.0 and cur_ts > 0.0 and dt > idle_reset_sec and (switched or raw_dist > 180.0):
        return 0.0, 0.0, switched

    if switched and prev_mon is not None and cur_mon is not None:
        logical_px, physical_m = _decompose_cross_monitor_step(x0, y0, prev_mon, x1, y1, cur_mon)
    else:
        mon = cur_mon or prev_mon
        eff_dpi = float(mon.get("effective_dpi", 96.0)) if mon else 96.0
        ppi = float(mon.get("ppi", 96.0)) if mon else 96.0
        scale = DEFAULT_DPI / max(48.0, eff_dpi)
        logical_px = raw_dist * scale
        physical_m = (raw_dist / max(50.0, ppi)) * METERS_PER_INCH

    # Guard against synthetic instantaneous `SetCursorPos` teleports within active window
    max_plausible_logical = max(1800.0, 16000.0 * min(dt if dt > 0.0 else 0.032, 0.5))
    if logical_px > max_plausible_logical:
        return 0.0, 0.0, switched

    return round(logical_px, 3), round(physical_m, 6), switched
