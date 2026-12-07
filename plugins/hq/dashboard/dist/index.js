/**
 * Bear HQ — Dashboard Plugin
 *
 * A top-down building where every Bear profile is a worker. Where a bear is, and what it is doing,
 * comes from the Kanban board (/api/plugins/kanban): a running task puts it at its desk, a blocked
 * one at the help desk, a review in the review room, nothing to do in the lounge. Notes you leave on
 * a worker are Kanban comments, which a running worker receives mid-run; the notes workers leave
 * land in your office inbox.
 *
 * Plain IIFE, no build step, like the Kanban plugin. Uses window.__HERMES_PLUGIN_SDK__ for React
 * and authenticated fetch/WebSocket helpers.
 */
(function () {
  "use strict";

  const SDK = window.__HERMES_PLUGIN_SDK__;
  if (!SDK) return;

  const { React } = SDK;
  const h = React.createElement;
  const { useState, useEffect, useCallback, useMemo, useRef } = SDK.hooks;
  const API = "/api/plugins/kanban";
  const ME = "you";

  // ── small helpers ────────────────────────────────────────────────────

  function hashNum(str) {
    let x = 2166136261;
    for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); }
    return x >>> 0;
  }
  function seeded(seed) {
    let s = seed || 1;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  const NEON = ["#22d3ee", "#a78bfa", "#f472b6", "#34d399", "#fb923c", "#facc15", "#60a5fa", "#f87171", "#4ade80", "#e879f9", "#2dd4bf", "#fbbf24"];
  const FURS = [
    { fur: "#8b5a2b", dark: "#5e3b1b", muzzle: "#d9b38c", ear: "#c48a5c" },
    { fur: "#a0522d", dark: "#6e3820", muzzle: "#e3bf94", ear: "#d08a62" },
    { fur: "#6b4226", dark: "#452a17", muzzle: "#c9a27a", ear: "#a6714a" },
    { fur: "#c68642", dark: "#8a5a2a", muzzle: "#f0d2a6", ear: "#e0a56a" },
    { fur: "#f3efe6", dark: "#c9c2b2", muzzle: "#ffffff", ear: "#f2c6c6" },
    { fur: "#3b2a20", dark: "#22170f", muzzle: "#8a6a52", ear: "#6e4c38" },
    { fur: "#d2a679", dark: "#9c774f", muzzle: "#f6e2c4", ear: "#eab98c" },
  ];
  function looksFor(name) {
    const n = hashNum(name);
    return { color: NEON[n % NEON.length], fur: FURS[(n >>> 8) % FURS.length] };
  }
  const STATE = {
    working: { label: "Working", c: "#4ade80" },
    waiting: { label: "Up next", c: "#a78bfa" },
    blocked: { label: "Needs you", c: "#fb923c" },
    review: { label: "Review", c: "#60a5fa" },
    idle: { label: "Free", c: "#94a3b8" },
  };
  function nowSec() { return Math.floor(Date.now() / 1000); }
  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const hh = Math.floor(sec / 3600), mm = Math.floor((sec % 3600) / 60), ss = sec % 60;
    const p = (v) => String(v).padStart(2, "0");
    return hh ? `${hh}:${p(mm)}:${p(ss)}` : `${p(mm)}:${p(ss)}`;
  }
  function fmtDur(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    if (sec < 60) return `${sec}s`;
    if (sec < 3600) return `${Math.floor(sec / 60)}m`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m`;
    return `${Math.floor(sec / 86400)}d ${Math.floor((sec % 86400) / 3600)}h`;
  }
  function ago(ts) {
    if (!ts) return "never";
    const d = nowSec() - ts;
    if (d < 10) return "just now";
    return `${fmtDur(d)} ago`;
  }
  function clip(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function displayName(name) { return name === "default" ? "Bear" : name ? name.charAt(0).toUpperCase() + name.slice(1) : name; }
  function jsonInit(method, body) {
    return { method: method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) };
  }
  function errText(e) {
    const m = String((e && e.message) || e || "Something went wrong");
    const j = m.indexOf("{");
    if (j >= 0) { try { const d = JSON.parse(m.slice(j)).detail; if (d) return typeof d === "string" ? d : JSON.stringify(d); } catch (_e) { /* not JSON */ } }
    return m;
  }

  // ── the building's floor plan (SVG units) ────────────────────────────

  const W = 1280, H = 800, CY = 390;
  const ROOMS = [
    { id: "board", label: "TASK BOARD", x: 40, y: 40, w: 290, h: 300, door: 185, top: true, neon: "#a78bfa", floor: "#16112a", line: "#211a3c" },
    { id: "floor", label: "WORKFLOOR", x: 340, y: 40, w: 560, h: 300, door: 620, top: true, neon: "#22d3ee", floor: "#0b1a20", line: "#10262e" },
    { id: "server", label: "SERVER ROOM", x: 910, y: 40, w: 330, h: 300, door: 1075, top: true, neon: "#34d399", floor: "#09160f", line: "#0f241a" },
    { id: "help", label: "HELP DESK", x: 40, y: 440, w: 290, h: 320, door: 185, top: false, neon: "#fb923c", floor: "#1d130b", line: "#2a1b0f" },
    { id: "review", label: "REVIEW ROOM", x: 340, y: 440, w: 260, h: 320, door: 470, top: false, neon: "#60a5fa", floor: "#0c1426", line: "#131f38" },
    { id: "lounge", label: "LOUNGE", x: 610, y: 440, w: 390, h: 320, door: 805, top: false, neon: "#f472b6", floor: "#1c0e18", line: "#291422" },
    { id: "office", label: "YOUR OFFICE", x: 1010, y: 440, w: 230, h: 320, door: 1125, top: false, neon: "#facc15", floor: "#1a160a", line: "#28220f" },
  ];
  const ROOM = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
  const ENTRANCE = { x: 46, y: CY };

  const DESKS = [];
  for (let i = 0; i < 12; i++) {
    const col = i % 6, row = Math.floor(i / 6);
    const cx = 392 + col * 88, deskY = row ? 196 : 92;
    DESKS.push({ x: cx, y: deskY + 70, deskY: deskY, act: "type" });
  }
  const BOARD_SPOTS = [[85, 276], [135, 282], [185, 276], [235, 282], [285, 276], [110, 318], [160, 322], [210, 318], [260, 322]].map((p) => ({ x: p[0], y: p[1], act: "wait" }));
  const HELP_SPOTS = [[100, 548], [150, 548], [200, 548], [250, 548], [100, 604], [150, 604], [200, 604], [250, 604], [175, 664]].map((p) => ({ x: p[0], y: p[1], act: "waithelp" }));
  const REVIEW_SEATS = [[404, 582], [536, 582], [398, 664], [542, 664], [470, 718]].map((p) => ({ x: p[0], y: p[1], act: "review" }));
  const LOUNGE_SPOTS = [
    { k: "sofa1", x: 660, y: 512, act: "sit" }, { k: "sofa2", x: 708, y: 512, act: "sit" }, { k: "sofa3", x: 756, y: 512, act: "sit" },
    { k: "coffee", x: 852, y: 506, act: "coffee" }, { k: "arcade", x: 958, y: 524, act: "game" },
    { k: "pool1", x: 826, y: 636, act: "pool" }, { k: "pool2", x: 912, y: 700, act: "pool" },
    { k: "bean1", x: 652, y: 718, act: "nap" }, { k: "bean2", x: 706, y: 730, act: "nap" },
    { k: "books", x: 652, y: 626, act: "read" }, { k: "dance1", x: 752, y: 614, act: "dance" }, { k: "dance2", x: 792, y: 640, act: "dance" },
    { k: "jukebox", x: 948, y: 732, act: "dance" },
  ];
  const COFFEE_TRIP = { x: 870, y: 506, act: "coffee" };
  const SERVER_TRIP = [{ x: 990, y: 318, act: "check" }, { x: 1060, y: 318, act: "check" }];
  const MAIL_SPOTS = [{ x: 1062, y: 512, act: "mail" }, { x: 1188, y: 512, act: "mail" }];
  const GRAB_SPOT = { x: 185, y: 236, act: "grab" };

  function roomAt(p) {
    for (const r of ROOMS) if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return r;
    return null;
  }
  function route(a, b) {
    const ra = roomAt(a), rb = roomAt(b);
    if (ra && rb && ra.id === rb.id) return [{ x: b.x, y: b.y }];
    const lane = CY + (Math.random() * 2 - 1) * 18;
    const pts = [];
    if (ra) { pts.push({ x: ra.door, y: ra.top ? ra.y + ra.h - 16 : ra.y + 16 }); pts.push({ x: ra.door, y: lane }); }
    else pts.push({ x: a.x, y: lane });
    if (rb) { pts.push({ x: rb.door, y: lane }); pts.push({ x: rb.door, y: rb.top ? rb.y + rb.h - 16 : rb.y + 16 }); }
    else pts.push({ x: b.x, y: lane });
    pts.push({ x: b.x, y: b.y });
    return pts;
  }

  // ── data: the board, who's running, profiles, the dispatcher, live events ──

  function useHQData() {
    const [board, setBoard] = useState(null);
    const [active, setActive] = useState([]);
    const [profiles, setProfiles] = useState([]);
    const [dispatcher, setDispatcher] = useState(null);
    const [error, setError] = useState(null);
    const [connected, setConnected] = useState(false);
    const [ticker, setTicker] = useState([]);
    const [taskTick, setTaskTick] = useState({});
    const listeners = useRef(new Set());
    const cursorRef = useRef(null);
    const boardRef = useRef(null);
    const reloadTimer = useRef(null);

    const reload = useCallback(function () {
      return Promise.all([SDK.fetchJSON(`${API}/board`), SDK.fetchJSON(`${API}/workers/active`)])
        .then(function (res) {
          boardRef.current = res[0];
          setBoard(res[0]);
          setActive((res[1] && res[1].workers) || []);
          setError(null);
          if (cursorRef.current == null) cursorRef.current = res[0].latest_event_id || 0;
        })
        .catch(function (e) { setError(errText(e)); });
    }, []);
    const scheduleReload = useCallback(function () {
      clearTimeout(reloadTimer.current);
      reloadTimer.current = setTimeout(reload, 350);
    }, [reload]);

    useEffect(function () {
      reload();
      const loadProfiles = () => SDK.fetchJSON(`${API}/profiles`).then((r) => setProfiles((r && r.profiles) || [])).catch(() => {});
      const loadDispatcher = () => SDK.fetchJSON(`${API}/dispatcher`).then(setDispatcher).catch(() => setDispatcher(null));
      loadProfiles(); loadDispatcher();
      const a = setInterval(reload, 10000), b = setInterval(loadProfiles, 60000), c = setInterval(loadDispatcher, 30000);
      return function () { clearInterval(a); clearInterval(b); clearInterval(c); clearTimeout(reloadTimer.current); };
    }, [reload]);

    // Live event stream, opened once the first board read gave us a cursor.
    const haveBoard = !!board;
    useEffect(function () {
      if (!haveBoard) return undefined;
      let closed = false, ws = null, backoff = 1000;
      function open() {
        if (closed) return;
        SDK.buildWsUrl(`${API}/events`, { since: String(cursorRef.current || 0) }).then(function (url) {
          if (closed) return;
          try { ws = new WebSocket(url); } catch (_e) { return; }
          ws.onopen = function () { backoff = 1000; setConnected(true); };
          ws.onmessage = function (ev) {
            let msg;
            try { msg = JSON.parse(ev.data); } catch (_e) { return; }
            if (!msg || !Array.isArray(msg.events) || !msg.events.length) return;
            cursorRef.current = msg.cursor || cursorRef.current;
            const tasks = taskIndex(boardRef.current);
            const lines = [];
            const bump = {};
            for (const e of msg.events) {
              if (e.task_id) bump[e.task_id] = 1;
              if (TICKER_KINDS.has(e.kind)) lines.push(e);
            }
            setTaskTick(function (prev) {
              const next = Object.assign({}, prev);
              Object.keys(bump).forEach((k) => { next[k] = (next[k] || 0) + 1; });
              return next;
            });
            if (lines.length) setTicker((prev) => lines.reverse().concat(prev).slice(0, 30));
            listeners.current.forEach((fn) => { try { fn(msg.events, tasks); } catch (_e) { /* a listener never breaks the stream */ } });
            scheduleReload();
          };
          ws.onclose = function (ev) {
            setConnected(false);
            if (closed || (ev && ev.code === 1008)) return;
            setTimeout(open, backoff);
            backoff = Math.min(backoff * 2, 30000);
          };
        }).catch(function () { setTimeout(open, backoff); backoff = Math.min(backoff * 2, 30000); });
      }
      open();
      return function () { closed = true; if (ws) try { ws.close(); } catch (_e) { /* already closed */ } };
    }, [haveBoard, scheduleReload]);

    const subscribe = useCallback(function (fn) {
      listeners.current.add(fn);
      return function () { listeners.current.delete(fn); };
    }, []);

    return { board, active, profiles, dispatcher, error, connected, ticker, taskTick, reload, subscribe, setDispatcher };
  }

  function allTasks(board) {
    const out = [];
    if (board) for (const col of board.columns || []) for (const t of col.tasks || []) out.push(t);
    return out;
  }
  function taskIndex(board) {
    const idx = {};
    for (const t of allTasks(board)) idx[t.id] = t;
    return idx;
  }
  const TICKER_KINDS = new Set(["created", "claimed", "spawned", "completed", "blocked", "unblocked", "review_requested", "commented", "crashed", "timed_out", "gave_up", "reclaimed"]);
  function tickerLine(e, t) {
    const title = t ? `“${clip(t.title, 48)}”` : "a task";
    const who = displayName((e.payload && (e.payload.profile || e.payload.author)) || (t && t.assignee) || "someone");
    switch (e.kind) {
      case "created": return t ? `📌 New task ${title}${t.assignee ? ` for ${displayName(t.assignee)}` : ""}` : "📌 A new task was pinned to the board";
      case "claimed": case "spawned": return `🐻 ${who} picked up ${title}`;
      case "completed": return `✅ ${who} finished ${title}`;
      case "blocked": return `✋ ${who} is stuck on ${title}`;
      case "unblocked": return `▶️ ${title} is moving again`;
      case "review_requested": return `🔍 ${who} wants a review of ${title}`;
      case "commented": return `💬 ${displayName((e.payload && e.payload.author) || "someone")} left a note on ${title}`;
      case "crashed": case "timed_out": case "gave_up": return `⚠️ ${who}'s run on ${title} ${e.kind.replace("_", " ")}`;
      case "reclaimed": return `↩️ ${title} went back on the board`;
      default: return null;
    }
  }

  // ── workers, from profiles + the board ───────────────────────────────

  const QUEUED = new Set(["triage", "todo", "scheduled", "ready"]);
  function buildWorkers(board, profiles, active) {
    const tasks = allTasks(board);
    const names = new Set((board && board.assignees) || []);
    for (const p of profiles) names.add(p.name);
    for (const t of tasks) if (t.assignee) names.add(t.assignee);
    const prof = Object.fromEntries(profiles.map((p) => [p.name, p]));
    const runByTask = Object.fromEntries((active || []).map((r) => [r.task_id, r]));
    const sorted = Array.from(names).sort((a, b) => (a === "default" ? -1 : b === "default" ? 1 : a.localeCompare(b)));
    const now = nowSec();
    const workers = sorted.map(function (name, i) {
      const mine = tasks.filter((t) => t.assignee === name);
      const by = (s) => mine.filter((t) => t.status === s);
      const running = by("running"), blocked = by("blocked"), review = by("review"), done = by("done");
      const queued = mine.filter((t) => QUEUED.has(t.status));
      const ready = queued.filter((t) => t.status === "ready");
      const state = running.length ? "working" : blocked.length ? "blocked" : review.length ? "review" : ready.length ? "waiting" : "idle";
      const current = running[0] || blocked[0] || review[0] || ready[0] || queued[0] || null;
      const run = running[0] ? runByTask[running[0].id] || null : null;
      const workSeconds = done.reduce((sum, t) => sum + ((t.age && t.age.time_to_complete_seconds) || 0), 0);
      const today = done.filter((t) => t.completed_at && now - t.completed_at < 86400).length;
      return Object.assign({ name, label: displayName(name), desk: i, profile: prof[name] || null, state, current, run,
        running, blocked, review, queued, done, workSeconds, today, onDisk: !!prof[name] }, looksFor(name));
    });
    const slots = {};
    for (const w of workers) { w.slot = slots[w.state] || 0; slots[w.state] = w.slot + 1; }
    return workers;
  }

  // ── a bear ───────────────────────────────────────────────────────────

  function BearBody(props) {
    const f = props.fur, shirt = props.shirt;
    return h("g", { className: "bod" },
      h("rect", { className: "leg l", x: -5.6, y: -7.5, width: 4.2, height: 7.5, rx: 2, fill: f.dark }),
      h("rect", { className: "leg r", x: 1.4, y: -7.5, width: 4.2, height: 7.5, rx: 2, fill: f.dark }),
      h("ellipse", { cx: 0, cy: -12.5, rx: 8.6, ry: 8.2, fill: shirt }),
      h("ellipse", { cx: 0, cy: -10.5, rx: 4.6, ry: 4.4, fill: "rgba(255,255,255,.18)" }),
      h("circle", { className: "arm l", cx: -8.2, cy: -11.5, r: 3, fill: f.fur }),
      h("circle", { className: "arm r", cx: 8.2, cy: -11.5, r: 3, fill: f.fur }),
      h("circle", { cx: -6.6, cy: -29, r: 3.7, fill: f.fur }),
      h("circle", { cx: 6.6, cy: -29, r: 3.7, fill: f.fur }),
      h("circle", { cx: -6.6, cy: -29, r: 1.9, fill: f.ear }),
      h("circle", { cx: 6.6, cy: -29, r: 1.9, fill: f.ear }),
      h("circle", { cx: 0, cy: -22.6, r: 8.6, fill: f.fur }),
      h("ellipse", { cx: 0, cy: -19.6, rx: 4.5, ry: 3.4, fill: f.muzzle }),
      h("ellipse", { cx: 0, cy: -20.9, rx: 1.7, ry: 1.15, fill: "#1a1210" }),
      h("circle", { cx: -3.2, cy: -24.4, r: 1.2, fill: "#120c0a" }),
      h("circle", { cx: 3.2, cy: -24.4, r: 1.2, fill: "#120c0a" }),
      h("circle", { cx: -5.4, cy: -20.6, r: 1.4, fill: "#ff8fa3", opacity: 0.25 }),
      h("circle", { cx: 5.4, cy: -20.6, r: 1.4, fill: "#ff8fa3", opacity: 0.25 }),
      props.crown ? h("path", { d: "M-5 -30 L-5 -35 L-2.5 -32.5 L0 -36 L2.5 -32.5 L5 -35 L5 -30 Z", fill: "#facc15", stroke: "#a16207", strokeWidth: 0.6 }) : null,
      props.headset ? h("g", null,
        h("path", { d: "M-8.4 -23 A8.6 8.6 0 0 1 8.4 -23", fill: "none", stroke: "#1f2937", strokeWidth: 1.7 }),
        h("rect", { x: -10, y: -25, width: 3, height: 5, rx: 1.2, fill: "#111827" }),
        h("path", { d: "M-8.6 -21 Q-7 -16 -2.5 -17", fill: "none", stroke: "#111827", strokeWidth: 1 })) : null);
  }

  function MiniBear(props) {
    const w = props.w;
    return h("svg", { viewBox: "-17 -38 34 40", width: props.size || 34, height: props.size || 34, "aria-hidden": "true" },
      h(BearBody, { fur: w.fur, shirt: w.color, crown: w.name === "default" }));
  }

  const ACT_BUBBLE = {
    type: "dots", waithelp: "!", review: "⌕", wait: "…", game: "★", dance: "♪", check: "⚙", read: null,
  };

  function Prop(props) {
    switch (props.act) {
      case "coffee": return h("g", { transform: "translate(9,-12)" },
        h("rect", { x: -2.5, y: -3, width: 5, height: 5.5, rx: 1, fill: "#f8fafc" }),
        h("path", { d: "M-1 -5 q1 -3 0 -6", stroke: "#cbd5e1", strokeWidth: 0.8, fill: "none", className: "bhq-steam" }));
      case "read": return h("rect", { x: -6, y: -16, width: 12, height: 8, rx: 1, fill: "#60a5fa", stroke: "#1e3a8a", strokeWidth: 0.8 });
      case "mail": return h("g", { transform: "translate(0,-44)" },
        h("rect", { x: -6, y: -4, width: 12, height: 8, rx: 1, fill: "#fde68a", stroke: "#a16207", strokeWidth: 0.7 }),
        h("path", { d: "M-6 -4 L0 1 L6 -4", fill: "none", stroke: "#a16207", strokeWidth: 0.7 }));
      case "grab": return h("rect", { x: 6, y: -20, width: 9, height: 7, fill: "#fef08a", transform: "rotate(-12)" });
      case "pool": return h("line", { x1: -14, y1: -6, x2: 10, y2: -14, stroke: "#d6b48a", strokeWidth: 1.6, strokeLinecap: "round" });
      case "nap": return h("g", null,
        h("text", { x: 8, y: -30, className: "bhq-zz", fill: "#c7d2fe", fontSize: 8, fontWeight: 700 }, "z"),
        h("text", { x: 12, y: -36, className: "bhq-zz", style: { animationDelay: "1.2s" }, fill: "#c7d2fe", fontSize: 6, fontWeight: 700 }, "z"));
      default: return null;
    }
  }

  function Bubble(props) {
    const kind = ACT_BUBBLE[props.act];
    if (!kind) return null;
    const c = props.act === "waithelp" ? "#fb923c" : props.act === "review" ? "#60a5fa" : props.act === "type" ? props.color : "#e2e8f0";
    return h("g", { transform: "translate(17,-44)" },
      h("g", { className: props.act === "waithelp" ? "bhq-alert" : "bhq-bubble" },
        h("rect", { x: -8, y: -7, width: kind === "dots" ? 18 : 14, height: 13, rx: 6.5, fill: "#0b0f15", stroke: c, strokeWidth: 1.1 }),
        kind === "dots"
          ? h("g", { className: "bhq-dots", fill: c }, h("circle", { cx: -3, cy: -0.5, r: 1.3 }), h("circle", { cx: 1, cy: -0.5, r: 1.3 }), h("circle", { cx: 5, cy: -0.5, r: 1.3 }))
          : h("text", { x: -1, y: 3.2, textAnchor: "middle", fill: c, fontSize: 9, fontWeight: 800 }, kind)));
  }

  function Confetti() {
    const bits = [[-12, -40, "#f472b6"], [10, -44, "#facc15"], [-4, -48, "#22d3ee"], [14, -34, "#4ade80"], [-15, -30, "#a78bfa"]];
    return h("g", { className: "bhq-bubble" }, bits.map((b, i) => h("rect", { key: i, x: b[0], y: b[1], width: 3, height: 3, fill: b[2], transform: `rotate(${i * 35} ${b[0]} ${b[1]})` })));
  }

  function BearSprite(props) {
    const { w, s, now, selected } = props;
    const celebrating = (now < s.celebrateUntil || s.act === "celebrate") && !s.walking;
    const act = s.walking ? "walk" : celebrating ? "celebrate" : s.act;
    const cls = "bhq-bear " + (s.walking ? "walk" : "") + " " + act + (selected ? " sel" : "");
    const tagW = Math.max(30, w.label.length * 5.6 + 12);
    return h("g", { transform: `translate(${s.x.toFixed(1)},${s.y.toFixed(1)})`, className: cls,
      onPointerUp: function (ev) { ev.stopPropagation(); props.onPick(w.name); }, role: "button", "aria-label": `${w.label}: ${STATE[w.state].label}` },
      h("ellipse", { className: "ring", cx: 0, cy: 0, rx: 18, ry: 6.5, fill: "none", stroke: "#facc15", strokeWidth: 1.6 }),
      h("ellipse", { cx: 0, cy: 0.5, rx: 13, ry: 4.2, fill: "rgba(0,0,0,.5)" }),
      h("g", { transform: `scale(${s.facing < 0 ? -1.55 : 1.55},1.55)` },
        h(BearBody, { fur: w.fur, shirt: w.color, crown: w.name === "default", headset: w.state === "working" && !s.walking && act === "type" }),
        !s.walking ? h(Prop, { act: act }) : null),
      celebrating ? h(Confetti) : !s.walking ? h(Bubble, { act: act, color: w.color }) : null,
      h("g", { transform: "translate(0,-64)" },
        h("rect", { x: -tagW / 2, y: -7, width: tagW, height: 13, rx: 4, fill: "rgba(5,7,10,.85)", stroke: w.color, strokeOpacity: 0.7, strokeWidth: 0.8 }),
        h("circle", { cx: -tagW / 2 + 6, cy: -0.5, r: 2.2, fill: STATE[w.state].c }),
        h("text", { x: 3, y: 3, textAnchor: "middle", fill: "#e6edf3", fontSize: 8, fontWeight: 700, fontFamily: "ui-monospace, Menlo, monospace" }, w.label.toUpperCase())));
  }

  // ── the static building (memoized; only redrawn when what it shows changes) ──

  const LED_COLORS = ["#4ade80", "#60a5fa", "#fbbf24", "#4ade80", "#22d3ee"];

  function Room(props) {
    const r = props.r;
    const doorY = r.top ? r.y + r.h : r.y;
    const plateY = r.top ? r.y : r.y + r.h;
    const plateW = r.label.length * 9.6 + 26;
    const plateX = r.x + r.w / 2;
    return h("g", { className: props.onClick ? "bhq-room-hit" : null, onPointerUp: props.onClick ? function (ev) { ev.stopPropagation(); props.onClick(); } : null },
      h("rect", { x: r.x, y: r.y, width: r.w, height: r.h, fill: `url(#bhq-tile-${r.id})` }),
      h("rect", { x: r.x, y: r.y, width: r.w, height: r.h, fill: `url(#bhq-wash-${r.id})` }),
      props.children,
      h("rect", { x: r.x, y: r.y, width: r.w, height: r.h, fill: "none", stroke: "#363d4b", strokeWidth: 8 }),
      h("rect", { className: "bhq-room-trim bhq-neon", x: r.x + 7, y: r.y + 7, width: r.w - 14, height: r.h - 14, rx: 3, fill: "none", stroke: r.neon, strokeOpacity: 0.55, strokeWidth: 1.4 }),
      h("rect", { x: r.door - 30, y: doorY - 7, width: 60, height: 14, fill: "#0e131b" }),
      h("rect", { x: r.door - 33, y: doorY - 8, width: 4, height: 16, fill: r.neon, className: "bhq-neon", opacity: 0.85 }),
      h("rect", { x: r.door + 29, y: doorY - 8, width: 4, height: 16, fill: r.neon, className: "bhq-neon", opacity: 0.85 }),
      h("g", { transform: `translate(${plateX},${plateY})` },
        h("rect", { x: -plateW / 2, y: -10, width: plateW, height: 20, rx: 5, fill: "#06080c", stroke: r.neon, strokeWidth: 1.2 }),
        h("text", { className: "bhq-label-t bhq-flicker", x: 0, y: 4.5, textAnchor: "middle", fill: r.neon, style: { filter: "url(#bhq-glow)" } }, r.label)));
  }

  function Plant(props) {
    return h("g", { transform: `translate(${props.x},${props.y}) scale(${props.s || 1})` },
      h("circle", { r: 9, fill: "#3f2a1d", stroke: "#2a1b12", strokeWidth: 2 }),
      h("circle", { cx: -4, cy: -3, r: 6, fill: "#15803d" }), h("circle", { cx: 4, cy: -4, r: 6, fill: "#16a34a" }),
      h("circle", { cx: 0, cy: 3, r: 6, fill: "#22c55e" }), h("circle", { cx: 0, cy: -1, r: 3, fill: "#4ade80", opacity: 0.6 }));
  }

  function Building(props) {
    const { cards, desks, counts, mail, dispatcherOn, onBoard, onOffice } = props;
    const r = seeded(7);
    const defs = h("defs", null,
      h("filter", { id: "bhq-glow", x: "-50%", y: "-50%", width: "200%", height: "200%" },
        h("feGaussianBlur", { stdDeviation: 2.2, result: "b" }),
        h("feMerge", null, h("feMergeNode", { in: "b" }), h("feMergeNode", { in: "SourceGraphic" }))),
      h("filter", { id: "bhq-softglow", x: "-80%", y: "-80%", width: "260%", height: "260%" }, h("feGaussianBlur", { stdDeviation: 6 })),
      h("pattern", { id: "bhq-grid", width: 40, height: 40, patternUnits: "userSpaceOnUse" },
        h("path", { d: "M40 0H0V40", fill: "none", stroke: "#0d1218", strokeWidth: 1 })),
      ROOMS.map((rm) => h("pattern", { key: rm.id, id: `bhq-tile-${rm.id}`, width: 26, height: 26, patternUnits: "userSpaceOnUse" },
        h("rect", { width: 26, height: 26, fill: rm.floor }),
        h("path", { d: "M26 0H0V26", fill: "none", stroke: rm.line, strokeWidth: 1.2 }))),
      ROOMS.map((rm) => h("radialGradient", { key: rm.id, id: `bhq-wash-${rm.id}`, cx: "50%", cy: "45%", r: "70%" },
        h("stop", { offset: "0%", stopColor: rm.neon, stopOpacity: 0.1 }),
        h("stop", { offset: "100%", stopColor: rm.neon, stopOpacity: 0 }))),
      h("pattern", { id: "bhq-checker", width: 16, height: 16, patternUnits: "userSpaceOnUse" },
        h("rect", { width: 16, height: 16, fill: "#3b1531" }), h("rect", { width: 8, height: 8, fill: "#4a1a3d" }), h("rect", { x: 8, y: 8, width: 8, height: 8, fill: "#4a1a3d" })),
      h("linearGradient", { id: "bhq-wood", x1: 0, y1: 0, x2: 0, y2: 1 }, h("stop", { offset: 0, stopColor: "#7c5534" }), h("stop", { offset: 1, stopColor: "#5b3d24" })),
      h("linearGradient", { id: "bhq-desk", x1: 0, y1: 0, x2: 0, y2: 1 }, h("stop", { offset: 0, stopColor: "#2b3445" }), h("stop", { offset: 1, stopColor: "#1c2330" })));

    // Task board: the queue, as sticky notes on a cork board.
    const cardColor = (t) => t.status === "triage" ? "#fbcfe8" : t.status === "todo" ? "#bfdbfe" : t.status === "scheduled" ? "#ddd6fe" : t.assignee ? "#c4b5fd" : "#fef08a";
    const boardRoom = h(Room, { r: ROOM.board, onClick: onBoard },
      h("rect", { x: 58, y: 62, width: 254, height: 124, rx: 5, fill: "#7a5432", stroke: "#3d2a18", strokeWidth: 5 }),
      h("rect", { x: 62, y: 66, width: 246, height: 116, rx: 3, fill: "url(#bhq-grid)", opacity: 0.25 }),
      cards.slice(0, 17).map(function (t, i) {
        const col = i % 6, row = Math.floor(i / 6);
        const x = 70 + col * 39, y = 74 + row * 36, tilt = ((hashNum(t.id) % 9) - 4);
        return h("g", { key: t.id, transform: `rotate(${tilt} ${x + 16} ${y + 13})` },
          h("title", null, `${t.title}${t.assignee ? ` → ${displayName(t.assignee)}` : " (anyone)"}`),
          h("rect", { x: x, y: y, width: 32, height: 27, rx: 1.5, fill: cardColor(t), opacity: 0.95 }),
          h("rect", { x: x + 4, y: y + 8, width: 22, height: 2, fill: "rgba(0,0,0,.25)" }),
          h("rect", { x: x + 4, y: y + 13, width: 17, height: 2, fill: "rgba(0,0,0,.2)" }),
          h("rect", { x: x + 4, y: y + 18, width: 20, height: 2, fill: "rgba(0,0,0,.2)" }),
          h("circle", { cx: x + 16, cy: y + 2, r: 2.4, fill: t.priority > 0 ? "#ef4444" : "#2563eb" }));
      }),
      h("g", { transform: `translate(${70 + (Math.min(cards.length, 17) % 6) * 39},${74 + Math.floor(Math.min(cards.length, 17) / 6) * 36})` },
        h("rect", { width: 32, height: 27, rx: 2, fill: "none", stroke: "#fde68a", strokeDasharray: "3 3", strokeWidth: 1.2, opacity: 0.7 }),
        h("text", { x: 16, y: 19, textAnchor: "middle", fill: "#fde68a", fontSize: 16, fontWeight: 700 }, "+")),
      h("text", { x: 185, y: 200, textAnchor: "middle", className: "bhq-small-t", fill: "#c4b5fd" }, cards.length ? `${cards.length} WAITING ON THE BOARD` : "BOARD IS CLEAR · CLICK TO ADD"),
      h("rect", { x: 70, y: 214, width: 230, height: 12, rx: 3, fill: "#2a2140" }),
      h("rect", { x: 92, y: 210, width: 22, height: 6, fill: "#f8fafc", opacity: 0.8 }), h("rect", { x: 96, y: 207, width: 22, height: 6, fill: "#e2e8f0", opacity: 0.8 }),
      h("circle", { cx: 270, cy: 218, r: 5, fill: "#fbbf24" }), h("circle", { cx: 282, cy: 219, r: 4, fill: "#f87171" }),
      h(Plant, { x: 312, y: 318, s: 0.9 }),
      h("g", { transform: "translate(60,300)" }, h("circle", { r: 9, fill: "#0b0f15", stroke: "#a78bfa", strokeWidth: 1.5 }), h("line", { x1: 0, y1: 0, x2: 0, y2: -6, stroke: "#e2e8f0", strokeWidth: 1.2 }), h("line", { x1: 0, y1: 0, x2: 4, y2: 2, stroke: "#e2e8f0", strokeWidth: 1.2 })));

    // Workfloor: one desk per worker.
    const floorRoom = h(Room, { r: ROOM.floor },
      h("rect", { x: 362, y: 56, width: 132, height: 20, rx: 3, fill: "#e5e7eb" }),
      h("path", { d: "M372 66 q10 -8 20 0 t20 0", stroke: "#2563eb", strokeWidth: 1.4, fill: "none" }),
      h("path", { d: "M420 70 l14 -9 l10 6 l14 -8", stroke: "#dc2626", strokeWidth: 1.4, fill: "none" }),
      h("rect", { x: 466, y: 60, width: 14, height: 11, fill: "#fde047" }),
      h("rect", { x: 664, y: 54, width: 168, height: 26, rx: 4, fill: "#05090c", stroke: "#22d3ee", strokeWidth: 1.2 }),
      h("text", { x: 676, y: 71, className: "bhq-small-t", fill: "#67e8f9" }, `RUNNING ${counts.working}`),
      [0, 1, 2, 3, 4, 5, 6, 7].map((i) => h("rect", { key: i, x: 760 + i * 8, y: 74 - (4 + ((i * 37 + counts.working * 13) % 14)), width: 5, height: 4 + ((i * 37 + counts.working * 13) % 14), fill: "#22d3ee", opacity: 0.8, className: "bhq-glow-pulse", style: { animationDelay: `${i * 0.2}s` } })),
      DESKS.map(function (d, i) {
        const owner = desks[i];
        const on = owner && owner.working;
        const sc = owner ? owner.color : "#334155";
        return h("g", { key: i },
          h("rect", { x: d.x - 33, y: d.deskY, width: 66, height: 28, rx: 4, fill: "url(#bhq-desk)", stroke: "#3b4658", strokeWidth: 1.2 }),
          h("rect", { x: d.x - 17, y: d.deskY + 2, width: 34, height: 15, rx: 2, fill: "#0a0f16", stroke: "#475569", strokeWidth: 1 }),
          on ? h("g", null,
            h("rect", { x: d.x - 15, y: d.deskY + 4, width: 30, height: 11, fill: sc, opacity: 0.18 }),
            h("clipPath", { id: `bhq-scr-${i}` }, h("rect", { x: d.x - 15, y: d.deskY + 4, width: 30, height: 11 })),
            h("g", { clipPath: `url(#bhq-scr-${i})` }, h("g", { className: "bhq-screen-scroll", style: { animationDelay: `${i * 0.37}s` } },
              [0, 1, 2, 3, 4, 5].map((k) => h("rect", { key: k, x: d.x - 13 + (k % 3) * 2, y: d.deskY + 5 + k * 3, width: 8 + ((k * 7 + i) % 14), height: 1.4, fill: sc, opacity: 0.9 })))),
            h("rect", { x: d.x - 17, y: d.deskY + 2, width: 34, height: 15, rx: 2, fill: "none", stroke: sc, strokeWidth: 1, className: "bhq-neon" })) : null,
          h("rect", { x: d.x - 12, y: d.deskY + 20, width: 24, height: 5, rx: 1, fill: "#111827", stroke: "#374151", strokeWidth: 0.6 }),
          h("circle", { cx: d.x + 24, cy: d.deskY + 10, r: 3.2, fill: "#f8fafc", opacity: 0.85 }),
          h("circle", { cx: d.x, cy: d.y + 4, r: 11, fill: "#1f2937", stroke: "#374151", strokeWidth: 1.5 }),
          owner ? h("g", null,
            h("rect", { x: d.x - 26, y: d.deskY - 11, width: 52, height: 9, rx: 2, fill: "#0b0f15", stroke: sc, strokeWidth: 0.8, strokeOpacity: 0.8 }),
            h("text", { x: d.x, y: d.deskY - 4, textAnchor: "middle", className: "bhq-tiny-t", fill: sc }, clip(owner.label.toUpperCase(), 11))) : null);
      }),
      h(Plant, { x: 358, y: 322, s: 0.9 }), h(Plant, { x: 882, y: 322, s: 0.9 }), h(Plant, { x: 882, y: 160, s: 0.8 }),
      h("g", { transform: "translate(358,160)" }, h("rect", { x: -8, y: -14, width: 16, height: 28, rx: 3, fill: "#cbd5e1" }), h("rect", { x: -6, y: -22, width: 12, height: 10, rx: 4, fill: "#7dd3fc", opacity: 0.8 })));

    // Server room: racks, a fan, and the live status screen.
    const racks = [0, 1, 2, 3, 4].map(function (i) {
      const x = 928 + i * 60;
      const leds = [];
      for (let row = 0; row < 11; row++) for (let col = 0; col < 3; col++) {
        const k = r();
        leds.push(h("rect", { key: `${row}-${col}`, x: x + 6 + col * 9, y: 72 + row * 11, width: 5, height: 2.4, fill: LED_COLORS[Math.floor(k * LED_COLORS.length)],
          className: "bhq-led " + (k < 0.33 ? "f" : k < 0.66 ? "s" : ""), style: { animationDelay: `${(k * 2).toFixed(2)}s` } }));
      }
      return h("g", { key: i }, h("rect", { x: x, y: 64, width: 40, height: 128, rx: 3, fill: "#0f172a", stroke: "#334155", strokeWidth: 1.5 }), leds);
    });
    const serverRoom = h(Room, { r: ROOM.server },
      h("path", { d: "M926 58 C990 50 1060 66 1226 56", stroke: "#f472b6", strokeWidth: 2, fill: "none", opacity: 0.7 }),
      h("path", { d: "M926 61 C1000 70 1080 52 1226 60", stroke: "#60a5fa", strokeWidth: 2, fill: "none", opacity: 0.7 }),
      racks,
      h("g", { transform: "translate(928,214)" },
        h("rect", { width: 190, height: 74, rx: 5, fill: "#03100a", stroke: "#34d399", strokeWidth: 1.4, className: "bhq-neon" }),
        h("text", { x: 12, y: 20, className: "bhq-small-t", fill: "#6ee7b7" }, `ACTIVE RUNS   ${counts.working}`),
        h("text", { x: 12, y: 36, className: "bhq-small-t", fill: "#6ee7b7" }, `ON THE BOARD  ${counts.queue}`),
        h("text", { x: 12, y: 52, className: "bhq-small-t", fill: "#6ee7b7" }, `DONE TODAY    ${counts.today}`),
        h("text", { x: 12, y: 67, className: "bhq-small-t", fill: dispatcherOn === false ? "#fb923c" : "#4ade80" }, dispatcherOn === false ? "DISPATCHER  OFF" : "DISPATCHER  ON")),
      h("g", { transform: "translate(1180,250)" },
        h("rect", { x: -44, y: -36, width: 88, height: 72, rx: 6, fill: "#111827", stroke: "#475569", strokeWidth: 1.5 }),
        h("circle", { r: 24, fill: "#0b1220", stroke: "#334155", strokeWidth: 2 }),
        h("g", { className: "bhq-spin" }, [0, 1, 2, 3].map((k) => h("ellipse", { key: k, rx: 4.5, ry: 19, fill: "#64748b", transform: `rotate(${k * 45})` }))),
        h("circle", { r: 4, fill: "#94a3b8" })),
      h("text", { x: 1180, y: 300, textAnchor: "middle", className: "bhq-tiny-t", fill: "#7dd3fc" }, "18°C · COOL"));

    // Help desk: where blocked workers wait for you.
    const helpRoom = h(Room, { r: ROOM.help },
      h("rect", { x: 66, y: 470, width: 238, height: 30, rx: 8, fill: "#3b2416", stroke: "#fb923c", strokeWidth: 1.3, className: "bhq-neon" }),
      h("circle", { cx: 92, cy: 485, r: 5, fill: "#fbbf24" }), h("rect", { x: 89, y: 489, width: 6, height: 2, fill: "#a16207" }),
      h("rect", { x: 250, y: 474, width: 34, height: 18, rx: 2, fill: "#0b0f15", stroke: "#fb923c", strokeWidth: 1 }),
      h("text", { x: 185, y: 490, textAnchor: "middle", className: "bhq-small-t" + (counts.blocked ? " bhq-glow-pulse" : ""), fill: counts.blocked ? "#fdba74" : "#9a7a5f" },
        counts.blocked ? `NEEDS YOU · ${counts.blocked}` : "ALL CLEAR"),
      [80, 135, 190, 245, 296].map((x, i, a) => h("g", { key: x },
        h("circle", { cx: x, cy: 636, r: 4, fill: "#fbbf24" }),
        i < a.length - 1 ? h("path", { d: `M${x} 636 Q${(x + a[i + 1]) / 2} 648 ${a[i + 1]} 636`, stroke: "#dc2626", strokeWidth: 2, fill: "none" }) : null)),
      h("rect", { x: 66, y: 722, width: 120, height: 14, rx: 4, fill: "url(#bhq-wood)" }),
      h(Plant, { x: 306, y: 734, s: 0.9 }));

    // Review room: a table where finished work waits for your OK.
    const reviewRoom = h(Room, { r: ROOM.review },
      h("rect", { x: 380, y: 458, width: 180, height: 22, rx: 3, fill: "#dbeafe", opacity: 0.9 }),
      h("rect", { x: 380, y: 458, width: 180, height: 22, rx: 3, fill: "none", stroke: "#60a5fa", className: "bhq-neon" }),
      h("text", { x: 470, y: 473, textAnchor: "middle", className: "bhq-small-t", fill: "#1e3a8a" }, counts.review ? `TO REVIEW · ${counts.review}` : "NOTHING TO REVIEW"),
      h("ellipse", { cx: 470, cy: 622, rx: 62, ry: 46, fill: "#1e293b", stroke: "#60a5fa", strokeWidth: 1.4, className: "bhq-neon" }),
      h("ellipse", { cx: 470, cy: 622, rx: 50, ry: 35, fill: "#223049" }),
      h("rect", { x: 446, y: 606, width: 22, height: 28, fill: "#f8fafc", opacity: 0.9, transform: "rotate(-8 457 620)" }),
      h("rect", { x: 474, y: 610, width: 22, height: 28, fill: "#e2e8f0", opacity: 0.9, transform: "rotate(6 485 624)" }),
      h("circle", { cx: 503, cy: 606, r: 6, fill: "none", stroke: "#facc15", strokeWidth: 2 }), h("line", { x1: 507, y1: 610, x2: 513, y2: 616, stroke: "#facc15", strokeWidth: 2 }),
      h(Plant, { x: 360, y: 740, s: 0.85 }), h(Plant, { x: 582, y: 740, s: 0.85 }));

    // Lounge: where free workers hang out.
    const lights = [];
    for (let i = 0; i < 18; i++) lights.push(h("circle", { key: i, cx: 626 + i * 21, cy: 452 + (i % 2) * 3, r: 2.2, fill: NEON[i % NEON.length], className: "bhq-twinkle", style: { animationDelay: `${(i * 0.23).toFixed(2)}s` } }));
    const loungeRoom = h(Room, { r: ROOM.lounge },
      h("ellipse", { cx: 760, cy: 620, rx: 106, ry: 58, fill: "url(#bhq-checker)", opacity: 0.85 }),
      h("ellipse", { cx: 760, cy: 620, rx: 106, ry: 58, fill: "none", stroke: "#f472b6", strokeOpacity: 0.5, strokeWidth: 1.5 }),
      lights,
      h("rect", { x: 630, y: 462, width: 156, height: 20, rx: 8, fill: "#7f1d1d" }),
      h("rect", { x: 630, y: 478, width: 156, height: 18, rx: 6, fill: "#b91c1c" }),
      h("rect", { x: 626, y: 464, width: 12, height: 34, rx: 6, fill: "#991b1b" }), h("rect", { x: 778, y: 464, width: 12, height: 34, rx: 6, fill: "#991b1b" }),
      h("rect", { x: 772, y: 470, width: 10, height: 22, rx: 3, fill: "#fbbf24", opacity: 0.7 }),
      h("rect", { x: 676, y: 540, width: 70, height: 24, rx: 5, fill: "url(#bhq-wood)" }),
      h("circle", { cx: 696, cy: 552, r: 5, fill: "#fef3c7" }), h("rect", { x: 712, y: 546, width: 18, height: 12, rx: 2, fill: "#22c55e" }),
      h("rect", { x: 808, y: 458, width: 96, height: 26, rx: 4, fill: "#7c2d12", stroke: "#fb923c", strokeWidth: 1 }),
      h("rect", { x: 820, y: 462, width: 18, height: 18, rx: 2, fill: "#1f2937" }), h("circle", { cx: 829, cy: 471, r: 3, fill: "#ef4444", className: "bhq-led s" }),
      h("path", { d: "M856 462 q2 -5 0 -10", stroke: "#e5e7eb", strokeWidth: 1, fill: "none", className: "bhq-steam" }),
      h("rect", { x: 850, y: 466, width: 10, height: 10, rx: 1, fill: "#f8fafc" }), h("rect", { x: 868, y: 466, width: 10, height: 10, rx: 1, fill: "#fde68a" }), h("rect", { x: 886, y: 466, width: 10, height: 10, rx: 1, fill: "#bfdbfe" }),
      h("g", { transform: "translate(932,456)" },
        h("rect", { width: 52, height: 50, rx: 5, fill: "#312e81", stroke: "#a78bfa", strokeWidth: 1.2, className: "bhq-neon" }),
        h("rect", { x: 7, y: 6, width: 38, height: 24, rx: 2, fill: "#0b0f15" }),
        h("rect", { x: 10, y: 9, width: 32, height: 18, fill: "#22d3ee", opacity: 0.35, className: "bhq-glow-pulse" }),
        h("rect", { x: 14, y: 14, width: 6, height: 6, fill: "#f472b6", className: "bhq-led" }), h("rect", { x: 28, y: 18, width: 6, height: 6, fill: "#facc15", className: "bhq-led s" }),
        h("circle", { cx: 16, cy: 40, r: 3, fill: "#ef4444" }), h("circle", { cx: 34, cy: 40, r: 3, fill: "#22c55e" })),
      h("g", { transform: "translate(846,598)" },
        h("rect", { width: 128, height: 70, rx: 10, fill: "#5b3d24" }),
        h("rect", { x: 7, y: 7, width: 114, height: 56, rx: 6, fill: "#15803d" }),
        [[7, 7], [64, 5], [121, 7], [7, 63], [64, 65], [121, 63]].map((p, i) => h("circle", { key: i, cx: p[0], cy: p[1], r: 4, fill: "#0b0f15" })),
        [[40, 30, "#facc15"], [52, 36, "#ef4444"], [46, 24, "#2563eb"], [88, 40, "#f8fafc"], [60, 28, "#7c3aed"]].map((b, i) => h("circle", { key: i, cx: b[0], cy: b[1], r: 3.2, fill: b[2] }))),
      h("circle", { cx: 652, cy: 720, r: 15, fill: "#7c3aed", opacity: 0.85 }), h("circle", { cx: 706, cy: 732, r: 15, fill: "#0891b2", opacity: 0.85 }),
      h("g", { transform: "translate(618,566)" },
        h("rect", { width: 14, height: 120, rx: 2, fill: "#3f2a1d" }),
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => h("rect", { key: i, x: 2, y: 4 + i * 11.5, width: 10, height: 9, fill: NEON[(i * 5) % NEON.length], opacity: 0.85 }))),
      h("g", { transform: "translate(932,712)" },
        h("rect", { width: 46, height: 38, rx: 10, fill: "#7c2d12", stroke: "#fbbf24", strokeWidth: 1.2, className: "bhq-neon" }),
        h("rect", { x: 8, y: 7, width: 30, height: 12, rx: 6, fill: "#fbbf24", opacity: 0.6, className: "bhq-glow-pulse" }),
        h("text", { x: 50, y: 4, fill: "#f472b6", fontSize: 10, className: "bhq-bubble" }, "♪"), h("text", { x: -8, y: 0, fill: "#22d3ee", fontSize: 8, className: "bhq-bubble", style: { animationDelay: ".8s" } }, "♫")),
      h(Plant, { x: 986, y: 600, s: 0.8 }));

    // Your office: the inbox, fed by your workers' notes.
    const cubbies = [];
    for (let i = 0; i < 12; i++) {
      const col = i % 6, row = Math.floor(i / 6), x = 1030 + col * 31, y = 458 + row * 18;
      cubbies.push(h("g", { key: i }, h("rect", { x: x, y: y, width: 29, height: 16, fill: "#2a220c", stroke: "#5c4a18", strokeWidth: 1 }),
        i < mail ? h("rect", { x: x + 6, y: y + 4, width: 17, height: 9, rx: 1, fill: "#fde68a", className: "bhq-glow-pulse", style: { animationDelay: `${i * 0.15}s` } }) : null));
    }
    const officeRoom = h(Room, { r: ROOM.office, onClick: onOffice },
      cubbies,
      h("rect", { x: 1054, y: 560, width: 142, height: 34, rx: 5, fill: "url(#bhq-wood)", stroke: "#3d2a18", strokeWidth: 1.5 }),
      h("rect", { x: 1108, y: 566, width: 32, height: 20, rx: 2, fill: "#0b0f15", stroke: "#facc15", strokeWidth: 1 }),
      h("rect", { x: 1111, y: 569, width: 26, height: 14, fill: "#facc15", opacity: 0.25, className: "bhq-glow-pulse" }),
      h("circle", { cx: 1172, cy: 574, r: 4, fill: "#f8fafc" }),
      h("circle", { cx: 1124, cy: 612, r: 13, fill: "#1f2937", stroke: "#facc15", strokeWidth: 1.4 }),
      h("text", { x: 1124, y: 615, textAnchor: "middle", className: "bhq-tiny-t", fill: "#facc15" }, "YOU"),
      h("g", { transform: "translate(1125,672)" },
        h("rect", { x: -78, y: -14, width: 156, height: 28, rx: 8, fill: "#0b0a05", stroke: "#facc15", strokeWidth: 1.3, className: "bhq-neon" }),
        h("text", { x: 0, y: 5, textAnchor: "middle", className: "bhq-small-t" + (mail ? " bhq-glow-pulse" : ""), fill: mail ? "#fde047" : "#a19148", fontSize: 10 },
          mail ? `INBOX · ${mail} NEW` : "INBOX · CLICK TO OPEN")),
      h("rect", { x: 1030, y: 712, width: 64, height: 26, rx: 4, fill: "#2a220c", stroke: "#5c4a18" }),
      [0, 1, 2].map((i) => h("rect", { key: i, x: 1036 + i * 19, y: 702 - (i === 1 ? 6 : 0), width: 12, height: 14 + (i === 1 ? 6 : 0), rx: 2, fill: "#facc15", opacity: 0.85 })),
      h("text", { x: 1062, y: 730, textAnchor: "middle", className: "bhq-tiny-t", fill: "#fde68a" }, `${counts.today} DONE TODAY`),
      h(Plant, { x: 1222, y: 738, s: 0.9 }));

    // Corridor, outer walls, entrance.
    const corridorLights = [];
    for (let x = 80; x < 1240; x += 70) corridorLights.push(h("circle", { key: x, cx: x, cy: 352, r: 3, fill: "#fef9c3", opacity: 0.8 }), h("circle", { key: `b${x}`, cx: x + 35, cy: 428, r: 3, fill: "#fef9c3", opacity: 0.8 }));
    const arrows = [];
    for (let x = 90; x < 1200; x += 120) arrows.push(h("path", { key: x, d: `M${x} 384 l7 6 l-7 6`, stroke: "#22d3ee", strokeWidth: 2, fill: "none", className: "bhq-arrow", style: { animationDelay: `${(x / 400).toFixed(2)}s` } }));

    return h("g", null,
      defs,
      h("rect", { x: -400, y: -400, width: W + 800, height: H + 800, fill: "#05070a" }),
      h("rect", { x: -400, y: -400, width: W + 800, height: H + 800, fill: "url(#bhq-grid)" }),
      h("rect", { x: 20, y: 20, width: 1240, height: 760, rx: 16, fill: "#0b0f15", stroke: "#2c3340", strokeWidth: 12 }),
      h("rect", { x: 30, y: 340, width: 1220, height: 100, fill: "#0e131b" }),
      h("rect", { x: 30, y: 376, width: 1220, height: 28, fill: "#121a25" }),
      h("rect", { x: 30, y: 376, width: 1220, height: 28, fill: "none", stroke: "#1b2636", strokeWidth: 1 }),
      corridorLights, arrows,
      h("rect", { x: 12, y: 360, width: 20, height: 60, fill: "#0e131b" }),
      h("rect", { x: 34, y: 366, width: 8, height: 48, rx: 2, fill: "#1e293b" }),
      h("g", { transform: "translate(66,354)" }, h("rect", { x: -18, y: -7, width: 36, height: 13, rx: 2, fill: "#052e16", stroke: "#22c55e" }), h("text", { x: 0, y: 3, textAnchor: "middle", className: "bhq-tiny-t", fill: "#4ade80" }, "ENTRANCE")),
      h("g", { transform: "translate(600,424)" }, h("rect", { x: -26, y: -6, width: 52, height: 10, rx: 3, fill: "url(#bhq-wood)" })),
      boardRoom, floorRoom, serverRoom, helpRoom, reviewRoom, loungeRoom, officeRoom);
  }

  // ── the live view: building + walking bears + camera ─────────────────

  const REDUCED = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEED = 92;

  function BuildingView(props) {
    const { workers, board, mail, dispatcherOn, selected, onPick, onBoard, onOffice, subscribe } = props;
    const sims = useRef(new Map());
    const workersRef = useRef(workers);
    workersRef.current = workers;
    const cam = useRef({ z: 1, cx: W / 2, cy: H / 2, tz: 1, tcx: W / 2, tcy: H / 2 });
    const followRef = useRef(null);
    const stageRef = useRef(null);
    const drag = useRef(null);
    const firstLoad = useRef(true);
    const [, setFrame] = useState(0);

    useEffect(function () {
      followRef.current = selected || null;
      const c = cam.current;
      if (selected) { c.tz = Math.max(c.tz, 1.7); } else { c.tz = 1; c.tcx = W / 2; c.tcy = H / 2; }
    }, [selected]);

    function desired(s, w, ctx) {
      switch (w.state) {
        case "working": return DESKS[w.desk % DESKS.length];
        case "waiting": return BOARD_SPOTS[w.slot % BOARD_SPOTS.length];
        case "blocked": return HELP_SPOTS[w.slot % HELP_SPOTS.length];
        case "review": return REVIEW_SEATS[w.slot % REVIEW_SEATS.length];
        default: {
          if (!s.lounge || (ctx.taken[s.lounge.k] && ctx.taken[s.lounge.k] !== s)) {
            const free = LOUNGE_SPOTS.filter((sp) => !ctx.taken[sp.k]);
            const pool = free.length ? free : LOUNGE_SPOTS;
            s.lounge = pool[Math.floor(Math.random() * pool.length)];
          }
          ctx.taken[s.lounge.k] = s;
          return s.lounge;
        }
      }
    }
    function go(s, spot, act, dwell, now) {
      if (REDUCED) { s.x = spot.x; s.y = spot.y; s.path = []; s.act = act; s.dwellUntil = now + dwell; return; }
      s.path = route(s, spot); s.pendingAct = act; s.dwellFor = dwell;
    }
    function step(s, w, dt, now, ctx) {
      if (s.path.length) {
        const p = s.path[0], dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy), mv = SPEED * dt;
        if (Math.abs(dx) > 0.4) s.facing = dx < 0 ? -1 : 1;
        if (d <= mv) {
          s.x = p.x; s.y = p.y; s.path.shift();
          if (!s.path.length) { s.act = s.pendingAct || "sit"; s.dwellUntil = now + (s.dwellFor || 0); }
        } else { s.x += (dx / d) * mv; s.y += (dy / d) * mv; }
        s.walking = s.path.length > 0;
        if (w.state === "idle" && s.lounge) ctx.taken[s.lounge.k] = s;
        return;
      }
      s.walking = false;
      if (now < s.dwellUntil) { if (s.lounge && w.state === "idle") ctx.taken[s.lounge.k] = s; return; }
      if (s.trip.length) { const t = s.trip.shift(); go(s, t, t.act, t.dwell || 0, now); return; }
      const want = desired(s, w, ctx);
      if (Math.hypot(want.x - s.x, want.y - s.y) > 2) { go(s, want, want.act, 0, now); return; }
      s.act = want.act;
      if (w.state === "working" && now > s.nextBreak) {
        s.nextBreak = now + 80 + Math.random() * 110;
        const spot = Math.random() < 0.6 ? COFFEE_TRIP : SERVER_TRIP[Math.floor(Math.random() * SERVER_TRIP.length)];
        s.trip.push(Object.assign({ dwell: 4 + Math.random() * 3 }, spot));
      }
      if (w.state === "idle" && now > s.nextWander) {
        s.nextWander = now + 10 + Math.random() * 18;
        if (Math.random() < 0.75) s.lounge = null;
      }
    }

    // React to board events: celebrate finishes, carry notes to your office, fetch new work.
    useEffect(function () {
      return subscribe(function (events, tasks) {
        const now = performance.now() / 1000;
        for (const e of events) {
          const t = tasks[e.task_id];
          if (e.kind === "commented") {
            const s = sims.current.get(e.payload && e.payload.author);
            if (s) s.trip.push(Object.assign({ dwell: 2.4 }, MAIL_SPOTS[Math.floor(Math.random() * MAIL_SPOTS.length)]));
            continue;
          }
          const s = sims.current.get((t && t.assignee) || (e.payload && e.payload.profile));
          if (!s) continue;
          if (e.kind === "completed") { s.celebrateUntil = now + 5; s.trip.unshift({ x: s.x, y: s.y, act: "celebrate", dwell: 4.5 }); }
          else if (e.kind === "claimed" || e.kind === "spawned") s.trip.unshift(Object.assign({ dwell: 1.4 }, GRAB_SPOT));
        }
      });
    }, [subscribe]);

    useEffect(function () {
      let raf = 0, last = performance.now();
      function loop(t) {
        const dt = Math.min(0.05, (t - last) / 1000); last = t;
        const now = t / 1000;
        const ws = workersRef.current;
        const map = sims.current;
        const ctx = { taken: {} };
        const seen = new Set();
        for (const w of ws) {
          seen.add(w.name);
          let s = map.get(w.name);
          if (!s) {
            s = { x: 0, y: 0, path: [], act: "sit", pendingAct: null, dwellUntil: 0, dwellFor: 0, facing: 1, trip: [], lounge: null,
              nextWander: now + 4 + Math.random() * 12, nextBreak: now + 25 + Math.random() * 90, celebrateUntil: 0, walking: false };
            const spot = desired(s, w, ctx);
            // On first load everyone is already in place; anyone who joins later walks in the front door.
            const at = firstLoad.current ? spot : ENTRANCE;
            s.x = at.x; s.y = at.y; s.act = spot.act;
            map.set(w.name, s);
          }
          step(s, w, dt, now, ctx);
        }
        for (const k of Array.from(map.keys())) if (!seen.has(k)) map.delete(k);
        if (ws.length) firstLoad.current = false;

        const c = cam.current;
        const f = followRef.current && map.get(followRef.current);
        // The drawer covers the right of the stage, so keep the followed bear left of centre.
        if (f) { c.tcx = f.x + (W / c.z) * 0.2; c.tcy = f.y - 24; }
        const k = REDUCED ? 1 : 0.08;
        c.z += (c.tz - c.z) * k; c.cx += (c.tcx - c.cx) * k; c.cy += (c.tcy - c.cy) * k;
        setFrame((n) => (n + 1) % 1000000);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return function () { cancelAnimationFrame(raf); };
    }, []);

    const counts = useMemo(function () {
      const c = { working: 0, blocked: 0, review: 0, queue: 0, today: 0 };
      for (const w of workers) { if (w.state === "working") c.working++; c.blocked += w.blocked.length; c.review += w.review.length; c.today += w.today; }
      c.queue = allTasks(board).filter((t) => QUEUED.has(t.status)).length;
      return c;
    }, [workers, board]);
    const cards = useMemo(() => allTasks(board).filter((t) => QUEUED.has(t.status)).sort((a, b) => (b.priority || 0) - (a.priority || 0)), [board]);
    const desks = useMemo(() => DESKS.map((_, i) => {
      const w = workers.find((x) => x.desk === i);
      return w ? { label: w.label, color: w.color, working: w.state === "working" } : null;
    }), [workers]);
    const deskKey = JSON.stringify(desks);
    const cardKey = cards.map((t) => `${t.id}:${t.status}:${t.priority}:${t.assignee}`).join(",");
    const staticKey = `${deskKey}|${cardKey}|${JSON.stringify(counts)}|${mail}|${dispatcherOn}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const building = useMemo(() => h(Building, { cards, desks, counts, mail, dispatcherOn, onBoard, onOffice }), [staticKey]);

    // Camera: clamp, then turn into a viewBox.
    const c = cam.current;
    c.z = Math.min(3, Math.max(1, c.z));
    const vw = W / c.z, vh = H / c.z;
    c.cx = Math.min(W - vw / 2, Math.max(vw / 2, c.cx));
    c.cy = Math.min(H - vh / 2, Math.max(vh / 2, c.cy));
    const viewBox = `${(c.cx - vw / 2).toFixed(1)} ${(c.cy - vh / 2).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;

    const now = performance.now() / 1000;
    const bears = workers.map((w) => ({ w, s: sims.current.get(w.name) })).filter((b) => b.s).sort((a, b) => a.s.y - b.s.y);

    function zoom(dz) {
      const cc = cam.current; cc.tz = Math.min(3, Math.max(1, cc.tz * dz));
      if (!followRef.current) { cc.tcx = cc.cx; cc.tcy = cc.cy; }
    }
    function fit() { followRef.current = null; const cc = cam.current; cc.tz = 1; cc.tcx = W / 2; cc.tcy = H / 2; }
    function onDown(ev) {
      if (ev.button !== undefined && ev.button !== 0) return;
      drag.current = { x: ev.clientX, y: ev.clientY, moved: false };
    }
    function onMove(ev) {
      const d = drag.current;
      if (!d || !stageRef.current) return;
      const dx = ev.clientX - d.x, dy = ev.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 5) return;
      d.moved = true; d.x = ev.clientX; d.y = ev.clientY;
      followRef.current = null;
      const cc = cam.current, scale = (W / cc.z) / stageRef.current.clientWidth;
      cc.cx -= dx * scale; cc.cy -= dy * scale; cc.tcx = cc.cx; cc.tcy = cc.cy;
    }
    function onUp(ev) {
      const d = drag.current; drag.current = null;
      if (d && d.moved) ev.stopPropagation();
    }

    // Zoomed out there is nothing to pan, so let a finger scroll the page instead.
    return h("div", { className: "bhq-stage", ref: stageRef, style: { touchAction: c.z > 1.05 ? "none" : "pan-y" }, onPointerDown: onDown, onPointerMove: onMove, onPointerUpCapture: onUp, onPointerLeave: () => { drag.current = null; } },
      h("svg", { viewBox: viewBox, preserveAspectRatio: "xMidYMid meet", role: "img", "aria-label": "Bear HQ building" },
        building,
        h("g", null, bears.map((b) => h(BearSprite, { key: b.w.name, w: b.w, s: b.s, now: now, selected: selected === b.w.name, onPick: onPick })))),
      h("div", { className: "bhq-rec" }, "LIVE · HQ CAM"),
      h("div", { className: "bhq-cam" },
        h("button", { type: "button", title: "Zoom in", "aria-label": "Zoom in", onClick: () => zoom(1.35) }, "+"),
        h("button", { type: "button", title: "Zoom out", "aria-label": "Zoom out", onClick: () => zoom(1 / 1.35) }, "−"),
        h("button", { type: "button", title: "Whole building", "aria-label": "Show the whole building", onClick: fit }, "⤢")),
      props.children);
  }

  // ── crew manifest, ticker ────────────────────────────────────────────

  function Pill(props) {
    const st = STATE[props.state];
    return h("span", { className: "bhq-pill" + (props.state === "working" ? " live" : ""), style: { "--c": st.c } }, props.text || st.label);
  }

  function Elapsed(props) {
    const [, tick] = useState(0);
    useEffect(function () { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
    return h("span", null, fmtClock(nowSec() - props.from));
  }

  function taskStart(t) { return (t && (t.current_run_started_at || t.started_at)) || null; }

  function CrewRow(props) {
    const w = props.w, t = w.current;
    let line = "Free. Ready for a task", meta = h("span", null, `✓ ${w.done.length} done`);
    let bar = null;
    if (w.state === "working") {
      line = t.title;
      meta = h(React.Fragment, null, h("span", null, "▶ ", h(Elapsed, { from: taskStart(t) || nowSec() })),
        h("span", null, w.run && w.run.last_heartbeat_at ? `♥ ${ago(w.run.last_heartbeat_at)}` : "starting"));
      bar = t.progress && t.progress.total ? h("div", { className: "bhq-bar" }, h("i", { style: { width: `${Math.round((t.progress.done / t.progress.total) * 100)}%`, "--c": w.color } }))
        : h("div", { className: "bhq-bar run" }, h("i", { style: { "--c": w.color } }));
    } else if (w.state === "blocked") { line = `Stuck: ${t.title}`; meta = h("span", null, "waiting on you"); }
    else if (w.state === "review") { line = `Review: ${t.title}`; meta = h("span", null, `done ${ago(t.completed_at || t.started_at)}`); }
    else if (w.state === "waiting") { line = `Next: ${t.title}`; meta = h("span", null, `${w.queued.length} queued`); }
    if (w.state !== "working") meta = h(React.Fragment, null, meta, h("span", null, w.today ? `${w.today} today` : w.profile && w.profile.model ? clip(w.profile.model, 18) : ""));
    return h("button", { type: "button", className: "bhq-crew-row" + (props.selected ? " sel" : ""), onClick: () => props.onPick(w.name) },
      h(MiniBear, { w: w }),
      h("div", { style: { minWidth: 0 } },
        h("div", { className: "nm" }, h("b", null, w.label), h(Pill, { state: w.state })),
        h("div", { className: "tk" }, line),
        bar,
        h("div", { className: "meta" }, meta)));
  }

  function Crew(props) {
    const order = { blocked: 0, review: 1, working: 2, waiting: 3, idle: 4 };
    const list = props.workers.slice().sort((a, b) => order[a.state] - order[b.state] || a.desk - b.desk);
    return h("aside", { className: "bhq-crew", "aria-label": "Crew" },
      h("div", { className: "bhq-crew-head" }, h("span", null, "CREW MANIFEST"), h("span", null, `${props.workers.length} ON STAFF`)),
      h("div", { className: "bhq-crew-list" }, list.map((w) => h(CrewRow, { key: w.name, w: w, selected: props.selected === w.name, onPick: props.onPick }))));
  }

  function Ticker(props) {
    // Worded at render time: an event can arrive before the board read that carries its task.
    const tasks = taskIndex(props.board);
    const lines = props.items.map((e) => ({ id: e.id, at: e.created_at, text: tickerLine(e, tasks[e.task_id]) })).filter((l) => l.text);
    const items = lines.length ? lines : [{ id: "idle", at: null, text: props.connected ? "Watching the board for activity…" : "Connecting to the board…" }];
    return h("div", { className: "bhq-ticker", "aria-live": "polite" },
      items.slice(0, 8).map((it) => h("span", { key: it.id }, it.at ? h("time", null, new Date(it.at * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })) : null, it.text)));
  }

  // ── a task's full record (comments, events, runs) ────────────────────

  function useTask(taskId, tick) {
    const [data, setData] = useState(null);
    const [err, setErr] = useState(null);
    const reload = useCallback(function () {
      if (!taskId) { setData(null); return Promise.resolve(); }
      return SDK.fetchJSON(`${API}/tasks/${encodeURIComponent(taskId)}`).then((d) => { setData(d); setErr(null); }).catch((e) => setErr(errText(e)));
    }, [taskId]);
    useEffect(function () { setData(null); reload(); }, [reload]);
    useEffect(function () { if (tick) reload(); }, [tick, reload]);
    return { data, err, reload };
  }

  function blockReason(detail) {
    if (!detail) return null;
    const ev = (detail.events || []).filter((e) => e.kind === "blocked" && e.payload && e.payload.reason).pop();
    return (ev && ev.payload.reason) || detail.task.last_failure_error || null;
  }

  // ── worker drawer: now / chat / history / log ────────────────────────

  function WorkerDrawer(props) {
    const { w, workers, taskTick, toast, reload, onClose } = props;
    const [tab, setTab] = useState(props.tab || "now");
    const defaultTask = (w.current && w.current.id) || (w.done[0] && w.done[0].id) || null;
    const [taskId, setTaskId] = useState(props.taskId || defaultTask);
    useEffect(function () { setTab(props.tab || "now"); setTaskId(props.taskId || defaultTask); /* new worker opened */ }, [w.name, props.taskId, props.tab]);  // eslint-disable-line react-hooks/exhaustive-deps
    const { data, reload: reloadTask } = useTask(taskId, taskTick[taskId]);
    const names = useMemo(() => new Set(workers.map((x) => x.name)), [workers]);
    const task = data && data.task;

    function act(promise, ok) {
      return promise.then(function (res) { if (ok) toast(ok); reload(); reloadTask(); return res; }).catch(function (e) { toast(errText(e), true); });
    }
    const patch = (id, body) => SDK.fetchJSON(`${API}/tasks/${encodeURIComponent(id)}`, jsonInit("PATCH", body));
    const comment = (id, body) => SDK.fetchJSON(`${API}/tasks/${encodeURIComponent(id)}/comments`, jsonInit("POST", { body: body, author: ME }));

    const lifetime = w.workSeconds + (w.state === "working" && taskStart(w.current) ? nowSec() - taskStart(w.current) : 0);
    const threads = [].concat(w.running, w.blocked, w.review, w.queued, w.done.slice(0, 8));

    return h(React.Fragment, null,
      h("div", { className: "bhq-scrim", onClick: onClose }),
      h("section", { className: "bhq-drawer", role: "dialog", "aria-label": `${w.label}` },
        h("div", { className: "bhq-drawer-head" },
          h(MiniBear, { w: w, size: 46 }),
          h("div", { style: { minWidth: 0 } },
            h("h2", null, w.label, " ", h(Pill, { state: w.state })),
            h("p", null, w.profile ? [w.profile.model, w.profile.provider].filter(Boolean).join(" · ") || "Bear profile" : "Assignee on the board (no profile on this machine)")),
          h("button", { type: "button", className: "bhq-x", onClick: onClose, "aria-label": "Close" }, "✕")),
        h("div", { className: "bhq-stats" },
          h("div", null, h("b", null, w.done.length), h("span", null, "Done")),
          h("div", null, h("b", null, w.today), h("span", null, "Today")),
          h("div", null, h("b", null, fmtDur(lifetime)), h("span", null, "On the clock")),
          h("div", null, h("b", null, w.queued.length), h("span", null, "Queued"))),
        h("div", { className: "bhq-tabs", role: "tablist" },
          [["now", "Now"], ["chat", "Chat"], ["history", "History"], ["log", "Log"]].map((t) =>
            h("button", { key: t[0], type: "button", role: "tab", "aria-selected": tab === t[0], className: "bhq-tab" + (tab === t[0] ? " on" : ""), onClick: () => setTab(t[0]) }, t[1]))),
        tab === "now" ? h(NowTab, { w, data, patch, comment, act, onChat: (id) => { setTaskId(id); setTab("chat"); }, toast, reload }) : null,
        tab === "chat" ? h(ChatTab, { w, names, data, threads, taskId, setTaskId, comment, act, reload, toast }) : null,
        tab === "history" ? h(HistoryTab, { w, onOpen: (id) => { setTaskId(id); setTab("chat"); } }) : null,
        tab === "log" ? h(LogTab, { task: task, taskId }) : null));
  }

  function NowTab(props) {
    const { w, data, patch, comment, act, onChat } = props;
    const t = w.current;
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const detail = data && t && data.task.id === t.id ? data : null;
    const run = (p, ok) => { setBusy(true); return act(p, ok).finally(() => { setBusy(false); setNote(""); }); };
    const withNote = (id, then) => (note.trim() ? comment(id, note.trim()) : Promise.resolve()).then(then);

    let headline = `${w.label} is free. Give them something to do below.`;
    if (w.state === "working") headline = `Working on this for `;
    else if (w.state === "blocked") headline = "Stuck and waiting for you:";
    else if (w.state === "review") headline = "Finished and wants your OK:";
    else if (w.state === "waiting") headline = "Up next, as soon as the dispatcher hands it over:";

    return h("div", { className: "bhq-body" },
      h("div", { className: "bhq-card" },
        h("div", { className: "sub" }, headline, w.state === "working" ? h("b", { style: { color: "#fff" } }, h(Elapsed, { from: taskStart(t) || nowSec() })) : null),
        t ? h(React.Fragment, null,
          h("h3", { style: { marginTop: 6 } }, t.title),
          w.state === "blocked" && blockReason(detail) ? h("div", { className: "txt", style: { color: "#fdba74" } }, `“${blockReason(detail)}”`) : null,
          t.latest_summary && !(w.state === "blocked" && (t.latest_summary || "").trim() === (blockReason(detail) || "").trim())
            ? h("div", { className: "txt" }, t.latest_summary) : t.body ? h("div", { className: "txt" }, clip(t.body, 600)) : null,
          h("div", { className: "bhq-kv" },
            h("span", null, "task ", h("b", null, t.id)),
            w.run && w.run.last_heartbeat_at ? h("span", null, "heartbeat ", h("b", null, ago(w.run.last_heartbeat_at))) : null,
            t.priority ? h("span", null, "priority ", h("b", null, t.priority)) : null,
            t.comment_count ? h("span", null, h("b", null, t.comment_count), " notes") : null),
          (w.state === "blocked" || w.state === "review") ? h("textarea", { className: "bhq-ta", style: { marginTop: 10 }, rows: 2, value: note, onChange: (e) => setNote(e.target.value),
            placeholder: w.state === "blocked" ? "Answer their question or tell them how to proceed (optional)" : "Feedback if you send it back (optional for approve)" }) : null,
          h("div", { className: "row" },
            h("button", { type: "button", className: "bhq-btn small", onClick: () => onChat(t.id) }, "💬 Open chat"),
            w.state === "working" && t.current_run_id ? h("button", { type: "button", className: "bhq-btn small warn", disabled: busy,
              onClick: () => run(SDK.fetchJSON(`${API}/runs/${t.current_run_id}/terminate`, jsonInit("POST", { reason: "Stopped from Bear HQ" })), `Stopped ${w.label}'s run`) }, "■ Stop run") : null,
            w.state === "blocked" ? h("button", { type: "button", className: "bhq-btn small good", disabled: busy,
              onClick: () => run(withNote(t.id, () => patch(t.id, { status: "ready" })), `${w.label} can carry on`) }, "▶ Unblock") : null,
            w.state === "review" ? h("button", { type: "button", className: "bhq-btn small good", disabled: busy,
              onClick: () => run(withNote(t.id, () => patch(t.id, { status: "done" })), "Approved") }, "✓ Approve") : null,
            w.state === "review" ? h("button", { type: "button", className: "bhq-btn small warn", disabled: busy || !note.trim(),
              onClick: () => run(withNote(t.id, () => patch(t.id, { status: "ready" })), "Sent back with your notes") }, "↩ Send back") : null,
            (t.status === "todo" || t.status === "triage") ? h("button", { type: "button", className: "bhq-btn small good", disabled: busy,
              onClick: () => run(patch(t.id, { status: "ready" }), "Queued for work") }, "▶ Start it") : null)) : null),
      w.queued.length > (w.state === "waiting" ? 1 : 0) ? h(React.Fragment, null,
        h("div", { className: "bhq-label" }, "Queue"),
        w.queued.filter((q) => !t || q.id !== t.id).map((q) => h("button", { key: q.id, type: "button", className: "bhq-card", style: { textAlign: "left", cursor: "pointer" }, onClick: () => onChat(q.id) },
          h("div", { className: "sub" }, q.status.toUpperCase(), q.priority ? ` · priority ${q.priority}` : ""), h("div", null, q.title)))) : null,
      h("div", { className: "bhq-label" }, "Give a task"),
      h(QuickTask, { w: w, act: act }),
      w.profile && w.profile.description ? h(React.Fragment, null,
        h("div", { className: "bhq-label" }, "About"),
        h("div", { className: "bhq-card" }, h("div", { className: "txt", style: { marginTop: 0 } }, w.profile.description),
          h("div", { className: "bhq-kv" }, h("span", null, h("b", null, w.profile.skill_count), w.profile.skill_count === 1 ? " skill" : " skills")))) : null);
  }

  function QuickTask(props) {
    const { w, act } = props;
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [busy, setBusy] = useState(false);
    function submit(ev) {
      ev.preventDefault();
      if (!title.trim()) return;
      setBusy(true);
      act(SDK.fetchJSON(`${API}/tasks`, jsonInit("POST", { title: title.trim(), body: body.trim() || null, assignee: w.name })), `Handed to ${w.label}`)
        .then(() => { setTitle(""); setBody(""); }).finally(() => setBusy(false));
    }
    return h("form", { className: "bhq-card", onSubmit: submit, style: { display: "flex", flexDirection: "column", gap: 8 } },
      h("input", { className: "bhq-in", value: title, onChange: (e) => setTitle(e.target.value), placeholder: `What should ${w.label} do?`, "aria-label": "Task title" }),
      h("textarea", { className: "bhq-ta", rows: 3, value: body, onChange: (e) => setBody(e.target.value), placeholder: "Details, links, what done looks like (optional)", "aria-label": "Task details" }),
      h("div", null, h("button", { type: "submit", className: "bhq-btn small primary", disabled: busy || !title.trim() }, "Hand it over")));
  }

  function ChatTab(props) {
    const { w, names, data, threads, taskId, setTaskId, comment, act } = props;
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);
    const listRef = useRef(null);
    const task = data && data.task && data.task.id === taskId ? data.task : null;
    const items = useMemo(function () {
      if (!data || !task) return [];
      const out = (data.comments || []).map((c) => ({ at: c.created_at, kind: names.has(c.author) ? "agent" : "me", who: names.has(c.author) ? displayName(c.author) : c.author === ME || c.author === "dashboard" ? "You" : c.author, text: c.body }));
      for (const e of data.events || []) {
        const p = e.payload || {};
        if (e.kind === "blocked") out.push({ at: e.created_at, kind: "sys", text: `✋ Blocked${p.reason ? `: ${p.reason}` : ""}` });
        else if (e.kind === "completed") out.push({ at: e.created_at, kind: "sys", text: "✅ Finished" });
        else if (e.kind === "review_requested") out.push({ at: e.created_at, kind: "sys", text: "🔍 Asked for review" });
        else if (e.kind === "claimed" || e.kind === "spawned") out.push({ at: e.created_at, kind: "sys", text: `🐻 ${displayName((p && p.profile) || task.assignee || "")} started work` });
        else if (e.kind === "unblocked") out.push({ at: e.created_at, kind: "sys", text: "▶️ Unblocked" });
      }
      const runs = data.runs || [];
      const last = runs[runs.length - 1];
      if (last && last.summary) out.push({ at: last.ended_at || last.started_at, kind: "agent", who: displayName(last.profile || task.assignee || ""), text: last.summary, summary: true });
      return out.sort((a, b) => a.at - b.at);
    }, [data, task, names]);
    useEffect(function () { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [items.length, taskId]);

    function send(ev) {
      ev.preventDefault();
      const msg = text.trim();
      if (!msg) return;
      setBusy(true);
      let p;
      if (taskId) p = act(comment(taskId, msg), w.state === "working" && task && task.status === "running" ? `Sent. ${w.label} gets it in a few seconds` : "Note left");
      else {
        const first = msg.split("\n")[0];
        p = act(SDK.fetchJSON(`${API}/tasks`, jsonInit("POST", { title: clip(first, 90), body: msg.length > first.length || first.length > 90 ? msg : null, assignee: w.name })), `New task for ${w.label}`);
      }
      p.then(() => setText("")).finally(() => setBusy(false));
    }
    const running = task && task.status === "running";
    return h(React.Fragment, null,
      h("div", { className: "bhq-body", ref: listRef },
        threads.length ? h("select", { className: "bhq-sel", value: taskId || "", onChange: (e) => setTaskId(e.target.value || null), "aria-label": "Conversation" },
          threads.map((t) => h("option", { key: t.id, value: t.id }, `${t.status === "running" ? "● " : ""}${clip(t.title, 60)} (${t.status})`))) : null,
        !taskId ? h("div", { className: "bhq-empty" }, `${w.label} has no tasks yet. Write one below and it becomes their first.`)
          : !data ? h("div", { className: "bhq-empty" }, "Loading…")
          : h("div", { className: "bhq-chat" },
            task && task.body ? h("div", { className: "bhq-msg me" }, h("small", null, "Task brief"), clip(task.body, 900)) : null,
            items.length ? items.map((m, i) => h("div", { key: i, className: "bhq-msg " + m.kind },
              m.kind !== "sys" ? h("small", null, `${m.who}${m.summary ? " · handoff summary" : ""} · ${ago(m.at)}`) : null, m.text))
              : h("div", { className: "bhq-empty" }, "No notes on this task yet."))),
      h("form", { className: "bhq-compose", onSubmit: send },
        h("textarea", { className: "bhq-ta", rows: 2, value: text, onChange: (e) => setText(e.target.value),
          onKeyDown: (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e); },
          placeholder: !taskId ? `Describe a task for ${w.label}…` : running ? `Message ${w.label} while they work…` : `Leave ${w.label} a note…`, "aria-label": "Message" }),
        h("button", { type: "submit", className: "bhq-btn primary", disabled: busy || !text.trim() }, taskId ? "Send" : "Assign")),
      h("div", { style: { padding: "0 18px 12px", fontSize: 11, color: "#5b6678", marginTop: -8 } },
        !taskId ? "Becomes a new task on the board, assigned to them."
          : running ? `${w.label} is working: your note reaches them mid-run within a few seconds.`
          : `${w.label} reads this the next time they work on this task.`));
  }

  function HistoryTab(props) {
    const { w, onOpen } = props;
    if (!w.done.length) return h("div", { className: "bhq-body" }, h("div", { className: "bhq-empty" }, `${w.label} hasn't finished anything yet.`));
    return h("div", { className: "bhq-body" }, w.done.slice(0, 40).map((t) =>
      h("button", { key: t.id, type: "button", className: "bhq-card", style: { textAlign: "left", cursor: "pointer" }, onClick: () => onOpen(t.id) },
        h("div", { className: "sub" }, `✓ ${ago(t.completed_at)}`, t.age && t.age.time_to_complete_seconds ? ` · took ${fmtDur(t.age.time_to_complete_seconds)}` : ""),
        h("div", { style: { fontWeight: 600, marginTop: 2 } }, t.title),
        t.latest_summary ? h("div", { className: "txt", style: { maxHeight: 64, overflow: "hidden" } }, t.latest_summary) : null)));
  }

  function LogTab(props) {
    const { task, taskId } = props;
    const [log, setLog] = useState(null);
    const running = task && task.status === "running";
    useEffect(function () {
      if (!taskId) return undefined;
      let alive = true;
      const load = () => SDK.fetchJSON(`${API}/tasks/${encodeURIComponent(taskId)}/log?tail=16000`).then((d) => alive && setLog(d)).catch(() => alive && setLog({ exists: false }));
      load();
      const t = running ? setInterval(load, 4000) : null;
      return () => { alive = false; if (t) clearInterval(t); };
    }, [taskId, running]);
    return h("div", { className: "bhq-body" },
      !taskId ? h("div", { className: "bhq-empty" }, "No task picked.")
        : !log ? h("div", { className: "bhq-empty" }, "Loading…")
        : !log.exists ? h("div", { className: "bhq-empty" }, "No worker log for this task yet. It appears once a worker starts on it.")
        : h("pre", { className: "bhq-log" }, (log.truncated ? "…\n" : "") + log.content));
  }

  // ── inbox: blocked, reviews, notes from the crew, finished work ──────

  const SEEN_KEY = "bear-hq:notes-seen";
  function readSeen() { try { return Number(localStorage.getItem(SEEN_KEY)) || 0; } catch (_e) { return 0; } }

  function useNotes(board, names) {
    const [notes, setNotes] = useState([]);
    const cache = useRef({});
    const boardRef = useRef(board);
    boardRef.current = board;
    const namesKey = Array.from(names).sort().join(",");
    const load = useCallback(function () {
      const b = boardRef.current;
      if (!b) return;
      const cands = allTasks(b).filter((t) => t.comment_count > 0)
        .sort((x, y) => Math.max(y.completed_at || 0, y.started_at || 0, y.created_at || 0) - Math.max(x.completed_at || 0, x.started_at || 0, x.created_at || 0))
        .slice(0, 16);
      Promise.all(cands.map(function (t) {
        const key = `${t.id}:${t.comment_count}`;
        if (cache.current[key]) return Promise.resolve(cache.current[key]);
        return SDK.fetchJSON(`${API}/tasks/${encodeURIComponent(t.id)}`).then((d) => { cache.current[key] = d; return d; }).catch(() => null);
      })).then(function (details) {
        const out = [];
        for (const d of details) {
          if (!d) continue;
          for (const c of d.comments || []) if (names.has(c.author)) out.push({ id: c.id, task: d.task, author: c.author, body: c.body, at: c.created_at });
        }
        out.sort((a, b) => b.at - a.at);
        setNotes(out.slice(0, 40));
      });
    }, [namesKey]);  // eslint-disable-line react-hooks/exhaustive-deps
    const commentTotal = allTasks(board).reduce((n, t) => n + (t.comment_count || 0), 0);
    useEffect(function () { load(); }, [load, commentTotal]);
    return notes;
  }

  function InboxDrawer(props) {
    const { workers, notes, onOpen, onClose, toast, reload } = props;
    const blocked = [], review = [], finished = [];
    const now = nowSec();
    for (const w of workers) {
      for (const t of w.blocked) blocked.push({ w, t });
      for (const t of w.review) review.push({ w, t });
      for (const t of w.done) if (t.completed_at && now - t.completed_at < 86400) finished.push({ w, t });
    }
    finished.sort((a, b) => b.t.completed_at - a.t.completed_at);
    const approve = (t) => SDK.fetchJSON(`${API}/tasks/${encodeURIComponent(t.id)}`, jsonInit("PATCH", { status: "done" })).then(() => { toast("Approved"); reload(); }).catch((e) => toast(errText(e), true));
    const byName = Object.fromEntries(workers.map((w) => [w.name, w]));
    const item = (key, w, t, sub, extra) => h("div", { key: key, className: "bhq-card" },
      h("div", { style: { display: "flex", gap: 10, alignItems: "center" } }, h(MiniBear, { w: w, size: 30 }),
        h("div", { style: { minWidth: 0, flex: 1 } }, h("div", { className: "sub" }, sub), h("div", { style: { fontWeight: 600 } }, t.title))),
      extra,
      h("div", { className: "row" }, h("button", { type: "button", className: "bhq-btn small", onClick: () => onOpen(w.name, t.id, "chat") }, "💬 Reply")));
    return h(React.Fragment, null,
      h("div", { className: "bhq-scrim", onClick: onClose }),
      h("section", { className: "bhq-drawer", role: "dialog", "aria-label": "Inbox" },
        h("div", { className: "bhq-drawer-head" },
          h("div", null, h("h2", null, "📬 Your inbox"), h("p", null, "What your crew needs from you, and what they've told you.")),
          h("button", { type: "button", className: "bhq-x", onClick: onClose, "aria-label": "Close" }, "✕")),
        h("div", { className: "bhq-body" },
          h("div", { className: "bhq-label" }, `Needs you · ${blocked.length}`),
          blocked.length ? blocked.map((b) => item(`b${b.t.id}`, b.w, b.t, `${b.w.label} is stuck`, null)) : h("div", { className: "bhq-empty" }, "Nobody is stuck."),
          h("div", { className: "bhq-label" }, `Ready for review · ${review.length}`),
          review.length ? review.map((b) => h("div", { key: `r${b.t.id}`, className: "bhq-card" },
            h("div", { style: { display: "flex", gap: 10, alignItems: "center" } }, h(MiniBear, { w: b.w, size: 30 }),
              h("div", { style: { minWidth: 0, flex: 1 } }, h("div", { className: "sub" }, `${b.w.label} finished`), h("div", { style: { fontWeight: 600 } }, b.t.title))),
            b.t.latest_summary ? h("div", { className: "txt" }, clip(b.t.latest_summary, 400)) : null,
            h("div", { className: "row" },
              h("button", { type: "button", className: "bhq-btn small good", onClick: () => approve(b.t) }, "✓ Approve"),
              h("button", { type: "button", className: "bhq-btn small", onClick: () => onOpen(b.w.name, b.t.id, "now") }, "Look closer")))) : h("div", { className: "bhq-empty" }, "Nothing waiting for your OK."),
          h("div", { className: "bhq-label" }, `Notes from your crew · ${notes.length}`),
          notes.length ? notes.map((n) => {
            const w = byName[n.author];
            if (!w) return null;
            return h("button", { key: `n${n.id}`, type: "button", className: "bhq-card", style: { textAlign: "left", cursor: "pointer", borderColor: n.at > props.seen ? "rgba(250,204,21,.45)" : undefined },
              onClick: () => onOpen(w.name, n.task.id, "chat") },
              h("div", { style: { display: "flex", gap: 10, alignItems: "center" } }, h(MiniBear, { w: w, size: 30 }),
                h("div", { style: { minWidth: 0 } }, h("div", { className: "sub" }, `${w.label} · ${ago(n.at)} · on “${clip(n.task.title, 40)}”`))),
              h("div", { className: "txt" }, clip(n.body, 500)));
          }) : h("div", { className: "bhq-empty" }, "No notes yet. Workers leave them on their tasks as they go."),
          h("div", { className: "bhq-label" }, `Finished today · ${finished.length}`),
          finished.length ? finished.slice(0, 20).map((b) => item(`f${b.t.id}`, b.w, b.t, `✓ ${b.w.label} · ${ago(b.t.completed_at)}`,
            b.t.latest_summary ? h("div", { className: "txt", style: { maxHeight: 80, overflow: "hidden" } }, b.t.latest_summary) : null))
            : h("div", { className: "bhq-empty" }, "Nothing finished in the last 24 hours."))));
  }

  // ── new task dialog ──────────────────────────────────────────────────

  function NewTask(props) {
    const { workers, onClose, toast, reload, onWarning } = props;
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [who, setWho] = useState(props.assignee || "");
    const [prio, setPrio] = useState("0");
    const [busy, setBusy] = useState(false);
    function submit(ev) {
      ev.preventDefault();
      if (!title.trim()) return;
      setBusy(true);
      SDK.fetchJSON(`${API}/tasks`, jsonInit("POST", { title: title.trim(), body: body.trim() || null, assignee: who || null, priority: Number(prio) }))
        .then(function (res) {
          toast(who ? `Handed to ${displayName(who)}` : "Pinned to the board");
          if (res && res.warning) onWarning(res.warning);
          reload(); onClose();
        })
        .catch((e) => toast(errText(e), true))
        .finally(() => setBusy(false));
    }
    return h(React.Fragment, null,
      h("div", { className: "bhq-scrim", onClick: onClose }),
      h("form", { className: "bhq-modal", onSubmit: submit, role: "dialog", "aria-label": "New task" },
        h("h2", null, "📌 New task"),
        h("label", null, "What needs doing?", h("input", { className: "bhq-in", autoFocus: true, value: title, onChange: (e) => setTitle(e.target.value), placeholder: "e.g. Research the best local models for coding" })),
        h("label", null, "Details", h("textarea", { className: "bhq-ta", rows: 4, value: body, onChange: (e) => setBody(e.target.value), placeholder: "Context, links, and what done looks like" })),
        h("div", { className: "grid2" },
          h("label", null, "Who", h("select", { className: "bhq-sel", value: who, onChange: (e) => setWho(e.target.value) },
            h("option", { value: "" }, "Anyone (pin it to the board)"),
            workers.map((w) => h("option", { key: w.name, value: w.name }, `${w.label}${w.state === "idle" ? " · free" : ""}`)))),
          h("label", null, "Priority", h("select", { className: "bhq-sel", value: prio, onChange: (e) => setPrio(e.target.value) },
            h("option", { value: "0" }, "Normal"), h("option", { value: "5" }, "High"), h("option", { value: "10" }, "Urgent")))),
        h("div", { style: { display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 4 } },
          h("button", { type: "button", className: "bhq-btn", onClick: onClose }, "Cancel"),
          h("button", { type: "submit", className: "bhq-btn primary", disabled: busy || !title.trim() }, who ? "Hand it over" : "Pin it"))));
  }

  // ── the page ─────────────────────────────────────────────────────────

  function HQPage() {
    const data = useHQData();
    const { board, active, profiles, dispatcher, error, connected, ticker, taskTick, reload, subscribe } = data;
    const [sel, setSel] = useState(null);
    const [inbox, setInbox] = useState(false);
    const [newTask, setNewTask] = useState(null);
    const [toastMsg, setToastMsg] = useState(null);
    const [warning, setWarning] = useState(null);
    const [seen, setSeen] = useState(readSeen);

    const workers = useMemo(() => (board ? buildWorkers(board, profiles, active) : []), [board, profiles, active]);
    const names = useMemo(() => new Set(workers.map((w) => w.name)), [workers]);
    const notes = useNotes(board, names);
    const unseen = notes.filter((n) => n.at > seen).length;
    const blockedN = workers.reduce((n, w) => n + w.blocked.length, 0);
    const reviewN = workers.reduce((n, w) => n + w.review.length, 0);
    const inboxN = blockedN + reviewN + unseen;

    const toast = useCallback(function (msg, isErr) {
      setToastMsg({ msg, err: !!isErr, at: Date.now() });
    }, []);
    useEffect(function () {
      if (!toastMsg) return undefined;
      const t = setTimeout(() => setToastMsg(null), 3200);
      return () => clearTimeout(t);
    }, [toastMsg]);

    const openInbox = useCallback(function () {
      setInbox(true);
      const t = nowSec();
      try { localStorage.setItem(SEEN_KEY, String(t)); } catch (_e) { /* private mode */ }
      setTimeout(() => setSeen(t), 1500);
    }, []);
    const pick = useCallback((name) => setSel({ name, taskId: null, tab: "now" }), []);
    const openWorker = useCallback((name, taskId, tab) => { setInbox(false); setSel({ name, taskId, tab }); }, []);
    const onBoard = useCallback(() => setNewTask({ assignee: "" }), []);

    if (error && !board) {
      const missing = /^404/.test(error);
      return h("div", { className: "bhq" },
        h("div", { className: "bhq-banner err" }, missing
          ? h("span", null, "Bear HQ runs on the Kanban board, and the Kanban plugin is turned off. Turn it back on in ", h("b", null, "Plugins"), ", then reload.")
          : h("span", null, "Couldn't reach the board: ", error)));
    }

    const counts = { working: 0, idle: 0, blocked: 0, review: 0, waiting: 0 };
    for (const w of workers) counts[w.state]++;
    const selected = sel && workers.find((w) => w.name === sel.name);
    const lonely = board && workers.length <= 1 && allTasks(board).length === 0;

    return h("div", { className: "bhq" },
      h("header", { className: "bhq-head" },
        h("div", { className: "bhq-title" },
          h("span", { className: "bhq-live" + (connected ? "" : " off"), title: connected ? "Live" : "Reconnecting" }),
          h("h1", null, "BEAR HQ"),
          h("small", null, "your crew, live")),
        h("div", { className: "bhq-counts" },
          ["working", "waiting", "blocked", "review", "idle"].map((k) => h("span", { key: k, className: "bhq-count", style: { "--c": STATE[k].c } }, h("i"), h("b", null, counts[k]), STATE[k].label))),
        h("div", { className: "bhq-actions" },
          h("button", { type: "button", className: "bhq-btn", onClick: openInbox }, "📬 Inbox", inboxN ? h("span", { className: "bhq-badge" }, inboxN) : null),
          h("button", { type: "button", className: "bhq-btn primary", onClick: () => setNewTask({ assignee: "" }) }, "＋ New task"))),
      dispatcher && dispatcher.running === false ? h("div", { className: "bhq-banner" },
        h("span", null, "💤 Nobody's on shift: tasks wait on the board until a gateway is running to hand them out. Start one with ", h("code", null, "bear gateway start"), ".")) : null,
      warning ? h("div", { className: "bhq-banner" }, h("span", null, warning), h("button", { type: "button", className: "bhq-btn small", style: { marginLeft: "auto" }, onClick: () => setWarning(null) }, "OK")) : null,
      h("div", { className: "bhq-main" },
        h(BuildingView, { workers, board, mail: unseen, dispatcherOn: dispatcher ? dispatcher.running : null, selected: sel && sel.name, onPick: pick, onBoard, onOffice: openInbox, subscribe },
          !board ? h("div", { className: "bhq-welcome" }, h("h2", null, "Opening the building…")) : null,
          lonely ? h("div", { className: "bhq-welcome" },
            h("h2", null, "🐻 Welcome to Bear HQ"),
            h("p", null, "Every Bear profile works here. Hand one a task and watch it walk to its desk; if it gets stuck it waits at the help desk, and its notes to you land in your office."),
            h("p", null, "Add more workers with ", h("code", null, "bear profile create researcher"), ", or just start by giving Bear something to do."),
            h("button", { type: "button", className: "bhq-btn primary", onClick: () => setNewTask({ assignee: workers[0] ? workers[0].name : "" }) }, "＋ Give the first task")) : null),
        h(Crew, { workers, selected: sel && sel.name, onPick: pick })),
      h(Ticker, { items: ticker, connected, board }),
      selected ? h(WorkerDrawer, { w: selected, workers, taskTick, toast, reload, tab: sel.tab, taskId: sel.taskId, onClose: () => setSel(null) }) : null,
      inbox ? h(InboxDrawer, { workers, notes, seen, onOpen: openWorker, onClose: () => setInbox(false), toast, reload }) : null,
      newTask ? h(NewTask, { workers, assignee: newTask.assignee, onClose: () => setNewTask(null), toast, reload, onWarning: setWarning }) : null,
      toastMsg ? h("div", { className: "bhq-toast" + (toastMsg.err ? " err" : ""), role: "status" }, toastMsg.msg) : null);
  }

  if (window.__HERMES_PLUGINS__ && typeof window.__HERMES_PLUGINS__.register === "function") {
    window.__HERMES_PLUGINS__.register("hq", HQPage);
  }
})();
