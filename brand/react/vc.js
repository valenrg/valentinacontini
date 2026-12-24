/* Valentina Contini: React components. Classic script, needs React 18 on window.
   Load tokens.css and components/bundle.css first, then this file; use window.VC.
   Same markup and classes as the A2UI renderer, with ordinary React props.
   Covers: Button, TextAction, Status, AgentState, Field, Select, Choice, Notice, ToolCall, ApprovalGate, Calendar, Table, Tabs. */
(function () {
  "use strict";
  var React = window.React, h = React.createElement;
  var STATUS = { "planned": "Planned", "hardware-ordered": "Hardware ordered", "in-progress": "In progress", "completed": "Completed", "optional": "Optional" };
  var STATE = { "thinking": "Thinking", "using-tools": "Using tools", "waiting": "Waiting for you", "done": "Done", "stopped": "Stopped" };
  function warn(m) { if (window.console) console.warn("[VC] " + m); }

  /* variant: "default" | "accent" */
  function Button(p) {
    return h("button", { type: p.type || "button", className: "vc-button", "data-vc-variant": p.variant === "accent" ? "accent" : undefined,
      disabled: p.disabled, "aria-pressed": p.pressed, onClick: p.onClick }, p.children);
  }
  function TextAction(p) {
    return h("a", { className: "vc-link-arrow", href: p.href || "#", target: p.external ? "_blank" : undefined, rel: p.external ? "noopener noreferrer" : undefined, onClick: p.onClick }, p.children);
  }
  /* status: one of the five fixed project words */
  function Status(p) {
    if (!STATUS[p.status]) { warn("Status must be one of " + Object.keys(STATUS).join(", ") + "; got " + p.status); return null; }
    return h("span", { className: "vc-status", "data-status": p.status }, STATUS[p.status]);
  }
  function AgentState(p) {
    if (!STATE[p.state]) { warn("AgentState must be one of " + Object.keys(STATE).join(", ") + "; got " + p.state); return null; }
    return h("span", { className: "vc-agent-state", "data-state": p.state, role: "status" }, STATE[p.state]);
  }
  function useId(p) { var r = React.useId(); return p || r; }

  function Field(p) {
    var id = useId(p.id);
    return h("div", { className: "vc-field" },
      h("label", { htmlFor: id }, p.label),
      h("input", { id: id, type: p.type || "text", value: p.value, defaultValue: p.defaultValue, onChange: p.onChange, spellCheck: false, autoComplete: p.autoComplete || "off",
        "aria-invalid": p.error ? "true" : undefined, "aria-describedby": id + "-h " + id + "-e" }),
      p.hint ? h("p", { className: "vc-field-hint", id: id + "-h" }, p.hint) : null,
      h("p", { className: "vc-field-error", id: id + "-e", "aria-live": "polite" }, p.error || ""));
  }
  /* options: [{label, value}] */
  function Select(p) {
    var id = useId(p.id);
    return h("div", { className: "vc-field" },
      h("label", { htmlFor: id }, p.label),
      h("select", { id: id, value: p.value, defaultValue: p.defaultValue, onChange: p.onChange, "aria-invalid": p.error ? "true" : undefined, "aria-describedby": id + "-h " + id + "-e" },
        (p.options || []).map(function (o) { return h("option", { key: o.value, value: o.value }, o.label); })),
      p.hint ? h("p", { className: "vc-field-hint", id: id + "-h" }, p.hint) : null,
      h("p", { className: "vc-field-error", id: id + "-e", "aria-live": "polite" }, p.error || ""));
  }
  /* multiple: checkboxes, else radios. value: array of chosen values. onChange(nextArray) */
  function Choice(p) {
    var name = useId(p.name), cur = p.value || [];
    return h("fieldset", { className: "vc-choice-group" },
      h("legend", null, p.label),
      (p.options || []).map(function (o) {
        var on = cur.indexOf(o.value) >= 0;
        return h("label", { className: "vc-choice", key: o.value },
          h("input", { type: p.multiple ? "checkbox" : "radio", name: name, checked: on, disabled: !!o.disabled,
            onChange: function () { if (p.onChange) p.onChange(p.multiple ? (on ? cur.filter(function (x) { return x !== o.value; }) : cur.concat(o.value)) : [o.value]); } }), " " + o.label);
      }));
  }
  /* tone: "error" or default. Closes itself, then calls onClose */
  function Notice(p) {
    var st = React.useState(false);
    if (st[0]) return null;
    var error = p.tone === "error";
    return h("div", { className: "vc-notice", role: error ? "alert" : "status", "data-tone": error ? "error" : undefined },
      h("span", { className: "vc-notice-meta" }, p.title || (error ? "Error" : "Notice")),
      h("p", null, p.children),
      h("button", { type: "button", className: "vc-notice-close", onClick: function () { st[1](true); if (p.onClose) p.onClose(); } }, "Close"));
  }
  /* name, args (string), result (string), state */
  function ToolCall(p) {
    var s = STATE[p.state] ? p.state : "done";
    return h("div", { className: "vc-tool" },
      h("span", { className: "vc-tool-name" }, p.name),
      h("span", { className: "vc-agent-state", "data-state": s }, STATE[s]),
      p.args ? h("pre", { className: "vc-tool-args" }, p.args) : null,
      p.result ? h("p", { className: "vc-tool-result" }, p.result) : null);
  }
  /* action, reaches, reversible, undoNote, draftNote, approveLabel, declineLabel, onApprove, onDecline.
     When reversible is false, focus starts on the decline button. */
  function ApprovalGate(p) {
    var tid = useId(p.id) + "-t", ref = React.useRef(null);
    React.useEffect(function () { if (!p.reversible && ref.current) ref.current.focus(); }, []);
    return h("div", { className: "vc-gate", role: "group", "aria-labelledby": tid },
      h("span", { className: "vc-meta" }, "Needs your approval"),
      h("h3", { id: tid }, p.action),
      h("dl", null,
        h("dt", null, "Reaches"), h("dd", null, p.reaches),
        h("dt", null, "Undo"), h("dd", null, p.undoNote || (p.reversible ? "Can be undone." : "Cannot be undone.")),
        p.draftNote ? h("dt", null, "Agent draft") : null, p.draftNote ? h("dd", null, p.draftNote) : null),
      h("div", { className: "vc-gate-actions" },
        h("button", { type: "button", className: "vc-button", "data-vc-variant": "accent", onClick: p.onApprove }, p.approveLabel || "Approve"),
        h("button", { type: "button", className: "vc-button", ref: ref, onClick: p.onDecline }, p.declineLabel || "Not now")));
  }

  /* ---- Calendar, Table, Tabs ---- */
  var FM = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
  var FL = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function parseIso(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null; }
  function toIso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }

  /* value: "YYYY-MM-DD" or "". onChange(isoString). Monday first. Arrow keys, Home, End, PageUp and PageDown move focus. */
  function Calendar(p) {
    var rawVal = p.value, selected = parseIso(rawVal), today = new Date(), init = selected || today;
    var st = React.useState({ view: new Date(init.getFullYear(), init.getMonth(), 1), focus: init }), state = st[0], setState = st[1];
    var bodyRef = React.useRef(null), moveFocus = React.useRef(false);
    React.useEffect(function () {
      if (moveFocus.current && bodyRef.current) { var b = bodyRef.current.querySelector('button[tabindex="0"]'); if (b) b.focus(); moveFocus.current = false; }
    });
    function go(d, focus) { moveFocus.current = !!focus; setState({ view: new Date(d.getFullYear(), d.getMonth(), 1), focus: d }); }
    function month(delta) { var v = new Date(state.view.getFullYear(), state.view.getMonth() + delta, 1); setState({ view: v, focus: new Date(v) }); }
    var first = new Date(state.view.getFullYear(), state.view.getMonth(), 1), off = (first.getDay() + 6) % 7, rows = [];
    for (var r = 0; r < 6; r++) {
      var cells = [];
      for (var c = 0; c < 7; c++) {
        (function (d, c) {
          cells.push(h("td", { key: c, role: "gridcell" },
            h("button", { type: "button", tabIndex: sameDay(d, state.focus) ? 0 : -1, "aria-label": FL.format(d),
              "data-outside": d.getMonth() !== state.view.getMonth() ? "" : undefined,
              "aria-selected": selected && sameDay(d, selected) ? "true" : "false", "aria-current": sameDay(d, today) ? "date" : undefined,
              onClick: function () { if (p.onChange) p.onChange(toIso(d)); go(d, true); } }, d.getDate())));
        })(new Date(state.view.getFullYear(), state.view.getMonth(), 1 - off + r * 7 + c), c);
      }
      rows.push(h("tr", { key: r }, cells));
    }
    function onKey(e) {
      var d = new Date(state.focus), k = e.key, m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[k];
      if (m) d.setDate(d.getDate() + m);
      else if (k === "Home") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      else if (k === "End") d.setDate(d.getDate() + (6 - (d.getDay() + 6) % 7));
      else if (k === "PageUp") d.setMonth(d.getMonth() - 1);
      else if (k === "PageDown") d.setMonth(d.getMonth() + 1);
      else return;
      e.preventDefault(); go(d, true);
    }
    return h("div", null,
      h("div", { className: "vc-calendar" },
        h("div", { className: "vc-calendar-head" },
          h("button", { type: "button", className: "vc-calendar-nav", "aria-label": "Previous month", onClick: function () { month(-1); } }, "\u2190"),
          h("h3", { className: "vc-calendar-title", "aria-live": "polite" }, FM.format(state.view)),
          h("button", { type: "button", className: "vc-calendar-nav", "aria-label": "Next month", onClick: function () { month(1); } }, "\u2192")),
        h("table", { role: "grid", "aria-label": p.label || "Choose a date" },
          h("thead", null, h("tr", null, ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(function (w, i) { return h("th", { key: i }, w); }))),
          h("tbody", { ref: bodyRef, onKeyDown: onKey }, rows))),
      h("p", { className: "vc-field-hint", style: { margin: "10px 0 0", color: "var(--vc-fg-muted)", fontSize: ".88rem" }, "aria-live": "polite" }, selected ? "Chosen: " + FL.format(selected) : (rawVal ? "That date is not valid." : "No date chosen.")));
  }

  /* columns: [{key, label, type?: "number" | "status"}], rows: [{key: value}]. The first column is the row header unless rowHeader is false. */
  function Table(p) {
    var cols = p.columns || [], rows = p.rows || [];
    return h("div", { className: "vc-table-wrap", tabIndex: 0, role: "region", "aria-label": p.caption || "Table" },
      h("table", { className: "vc-table" },
        p.caption ? h("caption", null, p.caption) : null,
        h("thead", null, h("tr", null, cols.map(function (c) { return h("th", { key: c.key, scope: "col", "data-num": c.type === "number" ? "" : undefined }, c.label); }))),
        h("tbody", null, rows.map(function (row, i) {
          return h("tr", { key: i }, cols.map(function (c, j) {
            var v = row[c.key] == null ? "" : String(row[c.key]);
            var inner = c.type === "status" && STATUS[v] ? h("span", { className: "vc-status", "data-status": v }, STATUS[v]) : v;
            if (c.type === "status" && !STATUS[v] && v) warn("Table status must be one of " + Object.keys(STATUS).join(", ") + "; got " + v);
            if (j === 0 && p.rowHeader !== false) return h("th", { key: c.key, scope: "row" }, inner);
            return h("td", { key: c.key, "data-num": c.type === "number" ? "" : undefined }, inner);
          }));
        }))));
  }

  /* tabs: [{title, content}]. Arrow keys, Home and End move between tabs. */
  function Tabs(p) {
    var tabs = p.tabs || [], uid = useId(p.id);
    var st = React.useState(0), idx = Math.min(st[0], Math.max(tabs.length - 1, 0)), setIdx = st[1];
    var refs = React.useRef([]), focusNext = React.useRef(false);
    React.useEffect(function () { if (focusNext.current && refs.current[idx]) { refs.current[idx].focus(); focusNext.current = false; } });
    function onKey(e, i) {
      var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault(); focusNext.current = true; setIdx((n + tabs.length) % tabs.length);
    }
    return h("div", { className: "vc-tabs" },
      h("div", { role: "tablist", "aria-label": p.label },
        tabs.map(function (t, i) {
          return h("button", { key: i, type: "button", role: "tab", className: "vc-tab", id: uid + "-t" + i, "aria-controls": uid + "-p" + i, "aria-selected": i === idx, tabIndex: i === idx ? 0 : -1,
            ref: function (el) { refs.current[i] = el; }, onClick: function () { setIdx(i); }, onKeyDown: function (e) { onKey(e, i); } }, t.title);
        })),
      tabs.map(function (t, i) {
        return h("div", { key: i, role: "tabpanel", className: "vc-tabpanel", id: uid + "-p" + i, "aria-labelledby": uid + "-t" + i, hidden: i !== idx }, i === idx ? t.content : null);
      }));
  }
  window.VC = { Button: Button, TextAction: TextAction, Status: Status, AgentState: AgentState, Field: Field, Select: Select, Choice: Choice, Notice: Notice, ToolCall: ToolCall, ApprovalGate: ApprovalGate, Calendar: Calendar, Table: Table, Tabs: Tabs, STATUS: STATUS, STATE: STATE };
})();
