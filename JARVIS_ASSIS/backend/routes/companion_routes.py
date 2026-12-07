"""
companion_routes.py — NEXORA AI Real-Time Desktop Companion Flask Blueprint
Endpoints under /api/companion for real-time WebRTC sessions, multimodal conversation,
screen observation, Windows UIA desktop control, browser intelligence, memory, and security.
"""
from flask import Blueprint, jsonify, request

from companion.browser_intel import (
    automate_browser,
    research_topic,
    summarize_webpage,
    web_search_live,
)
from companion.desktop_uia import (
    execute_desktop_action,
    find_recent_files,
    inspect_foreground_uia,
    list_open_windows,
)
from companion.orchestrator import (
    approve_and_run_pending,
    cancel_task,
    converse_and_orchestrate,
    create_openai_realtime_session,
    delete_companion_memory,
    get_companion_capabilities,
    list_tasks,
    search_companion_memory,
)
from companion.security_policy import (
    clear_emergency_stop,
    get_policy,
    get_recent_audit_logs,
    list_pending_approvals,
    trigger_emergency_stop,
    update_policy,
)
from companion.vision_screen import (
    analyze_screen,
    get_screen_status,
    set_screen_sharing_state,
)

companion_bp = Blueprint("companion", __name__, url_prefix="/api/companion")


@companion_bp.get("/capabilities")
def capabilities():
    return jsonify(get_companion_capabilities()), 200


@companion_bp.post("/realtime/session")
def realtime_session():
    data = request.get_json(silent=True) or {}
    voice = data.get("voice", "verse")
    instructions = data.get("instructions")
    res = create_openai_realtime_session(voice=voice, instructions=instructions)
    status = 200 if res.get("success") else (400 if not res.get("configured") else 502)
    return jsonify(res), status


@companion_bp.post("/converse")
def converse():
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    screen_frame_b64 = data.get("screen_frame_b64")
    provider = data.get("provider", "auto")
    language = data.get("language", "en-US")
    explicit_screen_consent = bool(data.get("explicit_screen_consent", False))
    res = converse_and_orchestrate(
        message=message,
        screen_frame_b64=screen_frame_b64,
        provider=provider,
        language=language,
        explicit_screen_consent=explicit_screen_consent,
    )
    return jsonify(res), (200 if res.get("success") or res.get("type") == "blocked" else 400)


# ── Live Screen Awareness ─────────────────────────────────────────────────────

@companion_bp.get("/screen/status")
def screen_status():
    return jsonify(get_screen_status()), 200


@companion_bp.post("/screen/consent")
def screen_consent():
    data = request.get_json(silent=True) or {}
    active = bool(data.get("active", False))
    paused = bool(data.get("paused", False))
    source = data.get("source", "webrtc")
    return jsonify(set_screen_sharing_state(active=active, paused=paused, source=source)), 200


@companion_bp.post("/screen/analyze")
def screen_analyze():
    data = request.get_json(silent=True) or {}
    image_b64 = data.get("image_b64")
    question = data.get("question") or "Explain what is displayed on my screen and highlight any errors."
    explicit = bool(data.get("explicit_desktop_capture", False))
    res = analyze_screen(image_b64=image_b64, question=question, explicit_desktop_capture=explicit)
    return jsonify(res), (200 if res.get("success") else 403)


# ── Windows Desktop & UI Automation ───────────────────────────────────────────

@companion_bp.get("/desktop/windows")
def desktop_windows():
    return jsonify({"windows": list_open_windows()}), 200


@companion_bp.get("/desktop/uia")
def desktop_uia():
    return jsonify(inspect_foreground_uia()), 200


@companion_bp.get("/desktop/recent-files")
def desktop_recent_files():
    q = request.args.get("q", "")
    days = int(request.args.get("days", 2))
    return jsonify(find_recent_files(query=q, days=days)), 200


@companion_bp.post("/desktop/action")
def desktop_action():
    data = request.get_json(silent=True) or {}
    action = data.get("action", "")
    params = data.get("params") or {}
    approved = bool(data.get("approved", False))
    res = execute_desktop_action(action=action, params=params, approved=approved)
    return jsonify(res), 200


# ── Live Internet & Browser Intelligence ──────────────────────────────────────

@companion_bp.post("/browser/search")
def browser_search():
    data = request.get_json(silent=True) or {}
    query = data.get("query", "")
    max_results = int(data.get("max_results", 6))
    return jsonify(web_search_live(query=query, max_results=max_results)), 200


@companion_bp.post("/browser/summarize")
def browser_summarize():
    data = request.get_json(silent=True) or {}
    url = data.get("url", "")
    question = data.get("question")
    return jsonify(summarize_webpage(url=url, question=question)), 200


@companion_bp.post("/browser/research")
def browser_research():
    data = request.get_json(silent=True) or {}
    query = data.get("query", "")
    return jsonify(research_topic(query=query)), 200


@companion_bp.post("/browser/navigate")
def browser_navigate():
    data = request.get_json(silent=True) or {}
    action = data.get("action", "navigate")
    url = data.get("url")
    params = data.get("params") or {}
    approved = bool(data.get("approved", False))
    return jsonify(automate_browser(action=action, url=url, params=params, approved=approved)), 200


# ── Tasks, Approvals, Emergency Stop & Security ───────────────────────────────

@companion_bp.get("/tasks")
def tasks_list():
    return jsonify({
        "tasks": list_tasks(limit=25),
        "pending_approvals": list_pending_approvals(),
    }), 200


@companion_bp.post("/tasks/<task_id>/cancel")
def tasks_cancel(task_id: str):
    return jsonify(cancel_task(task_id)), 200


@companion_bp.post("/approvals/<approval_id>")
def approvals_resolve(approval_id: str):
    data = request.get_json(silent=True) or {}
    approved = bool(data.get("approved", False))
    return jsonify(approve_and_run_pending(approval_id, approved=approved)), 200


@companion_bp.post("/emergency-stop")
def emergency_stop_route():
    data = request.get_json(silent=True) or {}
    action = data.get("action", "stop")
    if action == "clear":
        return jsonify(clear_emergency_stop()), 200
    return jsonify(trigger_emergency_stop(data.get("reason", "Owner triggered Emergency Stop"))), 200


@companion_bp.get("/security")
def security_status():
    return jsonify({
        "policy": get_policy(),
        "pending_approvals": list_pending_approvals(),
        "audit_logs": get_recent_audit_logs(limit=40),
    }), 200


@companion_bp.post("/security/policy")
def security_policy_update():
    data = request.get_json(silent=True) or {}
    return jsonify({"success": True, "policy": update_policy(data)}), 200


# ── Searchable Memory & Retention Controls ────────────────────────────────────

@companion_bp.get("/memory")
def memory_search():
    q = request.args.get("q", "")
    return jsonify(search_companion_memory(query=q)), 200


@companion_bp.delete("/memory")
def memory_delete():
    data = request.get_json(silent=True) or {}
    scope = data.get("scope") or request.args.get("scope", "history")
    fact_key = data.get("key") or request.args.get("key")
    return jsonify(delete_companion_memory(scope=scope, fact_key=fact_key)), 200
