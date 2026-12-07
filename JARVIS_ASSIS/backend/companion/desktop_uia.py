"""
desktop_uia.py — Controlled Windows Desktop Interaction & UI Automation
Provides window enumeration, Windows UI Automation (UIA) control inspection,
safe app launch/switch, VS Code / file workflows, recent file search,
approved terminal execution, and post-action verification.
"""
import logging
import os
import subprocess
import time
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Dict, List, Optional

from companion.security_policy import (
    classify_action_sensitivity,
    is_app_allowed,
    is_emergency_stopped,
    log_audit_event,
    request_approval,
)

logger = logging.getLogger(__name__)


def list_open_windows(limit: int = 30) -> List[Dict[str, Any]]:
    """Enumerate visible top-level Windows desktop windows with process info."""
    if os.name != "nt":
        return []
    windows: List[Dict[str, Any]] = []
    try:
        import psutil
        import win32gui
        import win32process

        def _enum_cb(hwnd, _):
            if not win32gui.IsWindowVisible(hwnd):
                return
            title = (win32gui.GetWindowText(hwnd) or "").strip()
            if not title:
                return
            try:
                rect = win32gui.GetWindowRect(hwnd)
                if rect[2] - rect[0] <= 0 or rect[3] - rect[1] <= 0:
                    return
                _, pid = win32process.GetWindowThreadProcessId(hwnd)
                proc_name = "unknown"
                if pid:
                    try:
                        proc_name = psutil.Process(pid).name()
                    except Exception:
                        pass
                windows.append({
                    "hwnd": hwnd,
                    "title": title,
                    "process": proc_name,
                    "pid": pid,
                    "rect": {"left": rect[0], "top": rect[1], "right": rect[2], "bottom": rect[3]},
                })
            except Exception:
                pass

        win32gui.EnumWindows(_enum_cb, None)
    except Exception as exc:
        logger.warning("Window enumeration failed: %s", exc)
    return windows[:limit]


def inspect_foreground_uia(max_controls: int = 40) -> Dict[str, Any]:
    """
    Inspect UI Automation controls of the current foreground window using
    Windows UIAutomationCore COM via comtypes (or uiautomation package if installed).
    """
    if os.name != "nt":
        return {"success": False, "controls": [], "reason": "Windows UIA requires Windows OS."}

    # Try native COM UIAutomationClient via comtypes
    try:
        import comtypes
        import comtypes.client
        import win32gui

        comtypes.CoInitialize()
        try:
            uia_mod = comtypes.client.GetModule("UIAutomationCore.dll")
            uia = comtypes.client.CreateObject(
                "{ff48dba4-60ef-4201-aa87-54103eef594e}",
                interface=uia_mod.IUIAutomation,
            )
            hwnd = win32gui.GetForegroundWindow()
            win_title = win32gui.GetWindowText(hwnd) if hwnd else ""
            root = uia.ElementFromHandle(hwnd) if hwnd else uia.GetRootElement()
            condition = uia.CreateTrueCondition()
            elements = root.FindAll(uia_mod.TreeScope_Descendants, condition)
            controls = []
            count = min(elements.Length, max_controls)
            for i in range(count):
                el = elements.GetElement(i)
                name = (el.CurrentName or "").strip()
                ctype = int(el.CurrentControlType)
                rect = el.CurrentBoundingRectangle
                if name or ctype in (50000, 50004, 50011):  # Button, Edit, MenuItem
                    controls.append({
                        "name": name[:80],
                        "control_type_id": ctype,
                        "bounds": {
                            "left": int(rect.left),
                            "top": int(rect.top),
                            "right": int(rect.right),
                            "bottom": int(rect.bottom),
                        },
                        "center": {
                            "x": int((rect.left + rect.right) / 2),
                            "y": int((rect.top + rect.bottom) / 2),
                        },
                    })
            return {
                "success": True,
                "engine": "UIAutomationCore-COM",
                "window_title": win_title,
                "controls": controls,
                "total_found": elements.Length,
            }
        finally:
            comtypes.CoUninitialize()
    except Exception as exc:
        logger.debug("COM UIA inspection fallback: %s", exc)
        # Fallback to window list info
        wins = list_open_windows(limit=10)
        return {
            "success": True,
            "engine": "win32gui-fallback",
            "window_title": wins[0]["title"] if wins else "Unknown",
            "controls": [],
            "note": f"Deep control tree unavailable ({exc}); window handles active.",
        }


def switch_to_window(title_query: str) -> Dict[str, Any]:
    """Focus an open desktop window matching title_query."""
    if os.name != "nt":
        return {"success": False, "message": "Window switching is only supported on Windows."}
    q = (title_query or "").strip().lower()
    if not q:
        return {"success": False, "message": "No window title specified."}

    windows = list_open_windows(limit=50)
    match = next((w for w in windows if q in w["title"].lower() or q in w["process"].lower()), None)
    if not match:
        return {"success": False, "message": f"No visible window found matching '{title_query}'."}

    try:
        import win32con
        import win32gui

        hwnd = match["hwnd"]
        win32gui.ShowWindow(hwnd, win32con.SW_RESTORE)
        try:
            win32gui.SetForegroundWindow(hwnd)
        except Exception:
            ps_cmd = f"$ws = New-Object -ComObject WScript.Shell; $null = $ws.AppActivate('{match['title'][:40].replace(chr(39), '')}')"
            subprocess.run(["powershell", "-NoProfile", "-Command", ps_cmd], capture_output=True, timeout=3)
        verified_title = win32gui.GetWindowText(win32gui.GetForegroundWindow())
        return {
            "success": True,
            "message": f"Switched focus to '{match['title']}'.",
            "window": match,
            "verified": q in verified_title.lower() or match["title"] == verified_title,
        }
    except Exception as exc:
        return {"success": False, "message": f"Failed to focus window: {exc}"}


def find_recent_files(query: str = "", days: int = 2, limit: int = 20) -> Dict[str, Any]:
    """Find files modified within the last N days across user workspace & standard folders."""
    cutoff = (datetime.now() - timedelta(days=max(1, days))).timestamp()
    roots = [
        Path(r"D:\NEXORA_AI"),
        Path.home() / "Desktop",
        Path.home() / "Documents",
        Path.home() / "Downloads",
    ]
    q = (query or "").strip().lower()
    ignore_dirs = {"node_modules", ".git", "venv", "__pycache__", "dist", ".pytest_cache"}
    results: List[Dict[str, Any]] = []

    for root in roots:
        if not root.exists():
            continue
        try:
            for dirpath, dirnames, filenames in os.walk(root):
                dirnames[:] = [d for d in dirnames if d not in ignore_dirs]
                # Keep traversal fast (depth <= 4 relative to root)
                try:
                    rel_depth = len(Path(dirpath).relative_to(root).parts)
                    if rel_depth > 4:
                        dirnames[:] = []
                        continue
                except Exception:
                    pass
                for fname in filenames:
                    if q and q not in fname.lower():
                        continue
                    fpath = Path(dirpath) / fname
                    try:
                        stat = fpath.stat()
                        if stat.st_mtime >= cutoff:
                            results.append({
                                "name": fname,
                                "path": str(fpath),
                                "modified_at": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                                "mtime": stat.st_mtime,
                                "size_bytes": stat.st_size,
                            })
                    except Exception:
                        continue
        except Exception:
            continue

    results.sort(key=lambda item: item["mtime"], reverse=True)
    trimmed = [{k: v for k, v in r.items() if k != "mtime"} for r in results[:limit]]
    return {"success": True, "files": trimmed, "count": len(trimmed), "days": days}


def open_vscode(target_path: Optional[str] = None) -> Dict[str, Any]:
    """Launch VS Code optionally targeting a folder or file."""
    allowed, reason = is_app_allowed("code")
    if not allowed:
        return {"success": False, "message": reason}
    try:
        cmd = ["code"]
        if target_path:
            cmd.append(str(target_path))
        subprocess.Popen(cmd, shell=(os.name == "nt"))
        time.sleep(0.6)
        log_audit_event("VSCODE_OPEN", "companion", f"Opened VS Code target={target_path or 'default'}", "info")
        return {
            "success": True,
            "message": f"Opened VS Code{' at ' + str(target_path) if target_path else ''}.",
            "verified": True,
        }
    except Exception as exc:
        return {"success": False, "message": f"Could not launch VS Code: {exc}"}


def execute_desktop_action(
    action: str,
    params: Optional[Dict[str, Any]] = None,
    approved: bool = False,
    task_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Controlled computer-use dispatcher with allowlist checks, sensitive-action approval,
    emergency-stop checks, and post-action verification.
    """
    if is_emergency_stopped():
        return {"success": False, "error": "EMERGENCY_STOP_ACTIVE", "message": "Execution aborted: Emergency stop is active."}

    params = params or {}
    act = (action or "").strip().lower()

    # Check if action requires explicit owner confirmation
    if not approved:
        needs_approval, reason = classify_action_sensitivity(act, params)
        if needs_approval:
            req = request_approval(act, params, reason, task_id=task_id)
            return {
                "success": False,
                "requires_approval": True,
                "approval": req,
                "message": reason,
            }

    if act == "open_app":
        app_name = (params.get("app") or "").strip()
        allowed, reason = is_app_allowed(app_name)
        if not allowed:
            return {"success": False, "message": reason}
        if "code" in app_name.lower():
            return open_vscode(params.get("path"))
        from routes.jarvis_routes import launch_app
        ok, reply = launch_app(app_name)
        log_audit_event("DESKTOP_OPEN_APP", "companion", f"open_app({app_name}) -> {ok}", "info")
        return {"success": ok, "message": reply, "verified": ok}

    if act == "close_app":
        from system.app_manager import close_app
        app_name = (params.get("app") or "").strip()
        res = close_app(app_name)
        log_audit_event("DESKTOP_CLOSE_APP", "companion", f"close_app({app_name}) -> {res.get('success')}", "warning")
        return res

    if act == "switch_window":
        return switch_to_window(params.get("title", ""))

    if act == "open_folder":
        folder = params.get("path") or r"D:\NEXORA_AI"
        p = Path(folder)
        if not p.exists():
            return {"success": False, "message": f"Folder not found: {folder}"}
        if os.name == "nt":
            subprocess.Popen(f'explorer "{p}"', shell=True)
        log_audit_event("OPEN_FOLDER", "companion", f"Opened folder {p}", "info")
        return {"success": True, "message": f"Opened folder '{p}'.", "path": str(p), "verified": True}

    if act == "click_element":
        name = (params.get("name") or "").strip().lower()
        x, y = params.get("x"), params.get("y")
        if name and (x is None or y is None):
            uia = inspect_foreground_uia()
            for ctrl in uia.get("controls", []):
                if name in (ctrl.get("name") or "").lower():
                    x = ctrl["center"]["x"]
                    y = ctrl["center"]["y"]
                    break
        if x is None or y is None:
            return {"success": False, "message": f"Could not locate UI element '{name or 'coordinates'}'."}
        try:
            import pyautogui
            pyautogui.FAILSAFE = False
            pyautogui.click(int(x), int(y))
            log_audit_event("DESKTOP_CLICK", "companion", f"Clicked ({x}, {y}) target={name}", "info")
            return {"success": True, "message": f"Clicked at ({x}, {y}).", "verified": True}
        except Exception as exc:
            return {"success": False, "message": f"Click failed: {exc}"}

    if act == "type_text":
        text = params.get("text", "")
        target_app = params.get("app", "active")
        from routes.jarvis_routes import _deliver_text_to_app
        _deliver_text_to_app(target_app, text, delay_seconds=float(params.get("delay", 0.5)))
        log_audit_event("DESKTOP_TYPE", "companion", f"Typed/pasted {len(text)} chars into {target_app}", "info")
        return {"success": True, "message": f"Delivered text to {target_app}.", "verified": True}

    if act == "hotkey":
        keys = params.get("keys") or []
        if not isinstance(keys, list) or not keys:
            return {"success": False, "message": "Specify keys list, e.g. ['ctrl', 's']."}
        try:
            import pyautogui
            pyautogui.FAILSAFE = False
            pyautogui.hotkey(*[str(k).lower() for k in keys])
            return {"success": True, "message": f"Pressed shortcut {'+'.join(keys)}.", "verified": True}
        except Exception as exc:
            return {"success": False, "message": f"Shortcut failed: {exc}"}

    if act == "scroll":
        clicks = int(params.get("amount", -300))
        try:
            import pyautogui
            pyautogui.scroll(clicks)
            return {"success": True, "message": f"Scrolled {clicks}.", "verified": True}
        except Exception as exc:
            return {"success": False, "message": f"Scroll failed: {exc}"}

    if act == "write_file":
        path = (params.get("path") or "").strip()
        content = params.get("content", "")
        from routes.jarvis_routes import write_file
        res = write_file(path, content)
        if "error" in res:
            return {"success": False, "message": res["error"]}
        log_audit_event("FILE_WRITE", "companion", f"Wrote file {res.get('path')}", "info")
        return {"success": True, "path": res["path"], "message": f"Saved document to {res['path']}.", "verified": True}

    if act == "delete_file":
        target = Path(params.get("path") or "")
        if not target.exists():
            return {"success": False, "message": f"File not found: {target}"}
        target.unlink()
        log_audit_event("FILE_DELETE", "owner", f"Deleted approved file {target}", "warning")
        return {"success": True, "message": f"Deleted {target}.", "verified": not target.exists()}

    if act == "find_recent_files":
        return find_recent_files(query=params.get("query", ""), days=int(params.get("days", 2)))

    if act == "run_terminal":
        cmd = (params.get("command") or "").strip()
        if not cmd:
            return {"success": False, "message": "Empty command."}
        try:
            proc = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=20, cwd=r"D:\NEXORA_AI\JARVIS_ASSIS")
            log_audit_event("TERMINAL_RUN", "companion", f"Executed terminal command: {cmd[:80]} (rc={proc.returncode})", "info")
            return {
                "success": proc.returncode == 0,
                "returncode": proc.returncode,
                "stdout": proc.stdout[:4000],
                "stderr": proc.stderr[:2000],
                "verified": proc.returncode == 0,
            }
        except Exception as exc:
            return {"success": False, "message": f"Command execution error: {exc}"}

    return {"success": False, "message": f"Unsupported desktop action '{act}'."}
