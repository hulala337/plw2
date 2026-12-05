"""Non-blocking native Windows system notification helper for Pelican Studio."""
from __future__ import annotations

import os
import subprocess
import sys
import threading
from contextlib import suppress

# Disabled automatically during headless self-tests or unit tests
SUPPRESS_SYSTEM_TOAST = False


def send_system_notification(title: str, message: str, tray_icon=None) -> bool:
    """Send a native OS notification without blocking the tracker thread.

    1. Uses active pystray.Icon.notify() balloon/toast when tray_icon is running.
    2. Falls back on Windows to a lightweight background WinRT Toast / NotifyIcon script
       passing text safely via environment variables (zero command-injection surface).
    """
    if SUPPRESS_SYSTEM_TOAST or "--self-test" in sys.argv:
        return False

    clean_title = (title or "鹈鹕办公桌宠").strip()[:64]
    clean_msg = (message or "提醒时间到啦！").strip()[:180]

    if tray_icon is not None and getattr(tray_icon, "HAS_NOTIFICATION", True):
        with suppress(Exception):
            tray_icon.notify(clean_msg, clean_title)
            return True

    if os.name != "nt":
        return False

    def _spawn_win_toast() -> None:
        ps_script = (
            "[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null;"
            "$tpl = [Windows.UI.Notifications.ToastTemplateType]::ToastText02;"
            "$xml = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent($tpl);"
            "$nodes = $xml.GetElementsByTagName('text');"
            "$nodes.Item(0).AppendChild($xml.CreateTextNode($env:PELICAN_TOAST_TITLE)) > $null;"
            "$nodes.Item(1).AppendChild($xml.CreateTextNode($env:PELICAN_TOAST_BODY)) > $null;"
            "$toast = [Windows.UI.Notifications.ToastNotification]::new($xml);"
            "[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('PelicanWorkbench').Show($toast)"
        )
        env = os.environ.copy()
        env["PELICAN_TOAST_TITLE"] = clean_title
        env["PELICAN_TOAST_BODY"] = clean_msg
        creation_flags = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
        with suppress(Exception):
            subprocess.run(
                ["powershell", "-NoProfile", "-NonInteractive", "-Command", ps_script],
                env=env,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=6,
                creationflags=creation_flags,
            )

    threading.Thread(target=_spawn_win_toast, daemon=True).start()
    return True
