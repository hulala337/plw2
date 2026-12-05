# -*- mode: python ; coding: utf-8 -*-
"""Reliable Windows build for Pelican Workbench (supports fast --onedir Setup & --onefile Portable)."""
import os
from pathlib import Path
from PyInstaller.utils.hooks import collect_all, collect_submodules

ROOT = Path(SPECPATH)
BUNDLE_MODE = os.environ.get('PELICAN_BUNDLE_MODE', 'onefile').strip().lower()

hiddenimports = [
    'clr',
    'uvicorn.logging',
    'uvicorn.loops.auto',
    'uvicorn.protocols.http.auto',
    'uvicorn.protocols.websockets.auto',
    'webview.platforms.edgechromium',
    'webview.platforms.winforms',
    'webview.platforms.win32',
    'pystray._win32',
    'win32timezone',
    'security.runtime_verify',
    'security.public_key',
    'workbench.monitors',
    'workbench.notifications',
    'workbench.tags_reminders',
    'workbench.updater',
    'workbench.weather',
]
hiddenimports += collect_submodules('workbench')
hiddenimports += collect_submodules('pynput')
hiddenimports += collect_submodules('security')

binaries = []
datas = [
    (str(ROOT / 'web'), 'web'),
    (str(ROOT / 'security' / 'release_manifest.json'), 'security'),
    (str(ROOT / 'security' / 'release_manifest.sig'), 'security'),
    (str(ROOT / 'VERSION.txt'), '.'),
]

for pkg in ('pythonnet', 'clr_loader', 'webview'):
    pkg_datas, pkg_bins, pkg_hidden = collect_all(pkg)
    datas += [d for d in pkg_datas if 'android' not in str(d[0]).lower()]
    binaries += pkg_bins
    hiddenimports += [h for h in pkg_hidden if 'android' not in h.lower()]

excludes = [
    'webview.platforms.android',
    'webview.platforms.cocoa',
    'webview.platforms.gtk',
    'webview.platforms.qt',
    'webview.platforms.qt5',
    'webview.platforms.pyside2',
    'webview.platforms.pyside6',
]

a = Analysis(
    [str(ROOT / 'app.py')],
    pathex=[str(ROOT)],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=excludes,
    noarchive=False,
)

pyz = PYZ(a.pure)
if BUNDLE_MODE == 'onedir':
    exe = EXE(
        pyz,
        a.scripts,
        [],
        exclude_binaries=True,
        name='PelicanWorkbench',
        icon=str(ROOT / 'web' / 'assets' / 'app_icon.ico'),
        debug=False,
        bootloader_ignore_signals=False,
        strip=False,
        upx=False,
        console=False,
        disable_windowed_traceback=False,
    )
    coll = COLLECT(
        exe,
        a.binaries,
        a.datas,
        strip=False,
        upx=False,
        upx_exclude=[],
        name='PelicanWorkbench',
    )
else:
    exe = EXE(
        pyz,
        a.scripts,
        a.binaries,
        a.datas,
        [],
        name='PelicanWorkbench',
        icon=str(ROOT / 'web' / 'assets' / 'app_icon.ico'),
        debug=False,
        bootloader_ignore_signals=False,
        strip=False,
        upx=False,
        console=False,
        disable_windowed_traceback=False,
    )
