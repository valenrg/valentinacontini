/* Valentina Contini A2UI renderer (React 18, classic script, no build step).
   Draws A2UI 1.0 surfaces described with a2ui/catalog.json using this system's vc- classes.
   Load tokens.css, components/bundle.css, React and ReactDOM first. Exposes window.VCA2UI.
   The agent never supplies styling: every component, property and enum value is checked here,
   and anything not in the catalog is dropped with a console warning. */
(function () {
  var React = window.React, ReactDOM = window.ReactDOM, h = React.createElement;
  var CATALOG_ID = "urn:valentinacontini:a2ui:catalog:v1";

  var STATUS = { "planned": "Planned", "hardware-ordered": "Hardware ordered", "in-progress": "In progress", "completed": "Completed", "optional": "Optional" };
  var STATE = { "thinking": "Thinking", "using-tools": "Using tools", "waiting": "Waiting for you", "done": "Done", "stopped": "Stopped" };
  var GAPS = ["space-2", "space-3", "space-4", "space-5", "space-6", "space-7"];
  var TEXT_VARIANTS = ["eyebrow", "display", "heading", "body", "lead", "caption", "mono"];
  var MAX_DEPTH = 24;

  function warn(msg) { if (window.console) console.warn("[VCA2UI] " + msg); }
  function pick(v, allowed, dflt) { return allowed.indexOf(v) >= 0 ? v : dflt; }

  /* ---- store: surfaces, components by id, data model ---- */
  function createStore() {
    var surfaces = {}, listeners = [], version = 0;
    function emit() { version++; listeners.forEach(function (l) { l(); }); }
    function surface(id) { return surfaces[id] || null; } /* only createSurface makes one */
    function setPath(obj, path, value) {
      var parts = String(path).split("/").filter(Boolean);
      if (!parts.length) return value;
      var root = Object.assign({}, obj), cur = root;
      parts.forEach(function (k, i) {
        if (i === parts.length - 1) cur[k] = value;
        else { cur[k] = Object.assign({}, cur[k]); cur = cur[k]; }
      });
      return root;
    }
    return {
      apply: function (msg) {
        if (msg.version && msg.version !== "1.0" && msg.version !== "v0.9") warn("Unexpected protocol version " + msg.version + "; this renderer follows 1.0.");
        if (msg.createSurface) {
          var c = msg.createSurface;
          if (c.catalogId !== CATALOG_ID) {
            warn("Refused surface " + c.surfaceId + ": catalogId " + (c.catalogId || "(missing)") + " is not " + CATALOG_ID + ".");
            delete surfaces[c.surfaceId]; emit(); return;
          }
          var s = surfaces[c.surfaceId] = { catalogId: c.catalogId, components: {}, data: {} };
          /* v1.0 allows the first components and data model inline in createSurface */
          (c.components || []).forEach(function (comp) { if (comp && comp.id) s.components[comp.id] = comp; });
          if (c.dataModel && typeof c.dataModel === "object") s.data = c.dataModel;
        } else if (msg.updateComponents) {
          var u = msg.updateComponents, t = surface(u.surfaceId);
          if (!t) { warn("Ignored updateComponents for unknown surface " + u.surfaceId + "."); return; }
          (u.components || []).forEach(function (comp) { if (comp && comp.id) t.components[comp.id] = comp; });
        } else if (msg.updateDataModel) {
          var d = msg.updateDataModel, ds = surface(d.surfaceId);
          if (!ds) { warn("Ignored updateDataModel for unknown surface " + d.surfaceId + "."); return; }
          ds.data = setPath(ds.data, d.path || "/", d.value);
        } else if (msg.deleteSurface) {
          delete surfaces[msg.deleteSurface.surfaceId];
        } else { warn("Ignored message with no known operation."); return; }
        emit();
      },
      setData: function (surfaceId, path, value) { var s = surface(surfaceId); if (!s) return; s.data = setPath(s.data, path, value); emit(); },
      get: function (id) { return surfaces[id]; },
      subscribe: function (l) { listeners.push(l); return function () { listeners = listeners.filter(function (x) { return x !== l; }); }; },
      version: function () { return version; }
    };
  }

  /* A2UI 1.0 writes a data binding as {"@path": "/x"}; the older {"path"} form is still read. */
  function bindPath(v) { return v && typeof v === "object" ? (typeof v["@path"] === "string" ? v["@path"] : typeof v.path === "string" ? v.path : null) : null; }
  function lookup(data, path) {
    return String(path).split("/").filter(Boolean).reduce(function (o, k) { return o == null ? undefined : o[k]; }, data);
  }
  function val(v, data) {
    var bp = bindPath(v); if (bp) return lookup(data, bp);
    if (v && typeof v === "object") return undefined; /* function calls are not run here */
    return v;
  }
  function str(v, data) { var r = val(v, data); return r == null ? "" : String(r); }

  /* ---- actions: events go to the host; only openUrl may run locally ---- */
  function dispatch(action, ctx, sourceId) {
    if (!action) return;
    if (action.event) {
      var context = {};
      Object.keys(action.event.context || {}).forEach(function (k) { context[k] = val(action.event.context[k], ctx.data); });
      ctx.onEvent && ctx.onEvent({ name: action.event.name, surfaceId: ctx.surfaceId, sourceComponentId: sourceId, context: context });
    } else if (action.functionCall) {
      var fc = action.functionCall, name = fc["@call"] || fc.call, args = fc.args || {};
      var url = str(args.url, ctx.data);
      if (name === "openUrl" && /^https?:\/\//i.test(url)) window.open(url, "_blank", "noopener,noreferrer");
      else warn("Refused functionCall " + name);
    }
  }

  /* ---- components ---- */
  var C = {};
  function kids(comp, ctx, depth) {
    var list = Array.isArray(comp.children) ? comp.children : [];
    if (!Array.isArray(comp.children) && comp.children) warn("Template children are not supported in this renderer.");
    return list.map(function (id) { return renderNode(id, ctx, depth + 1); });
  }

  C.Section = function (comp, ctx, depth) {
    return h("section", { "data-surface": pick(comp.surface, ["paper", "ink"], "paper") },
      h("div", { className: "vc-shell vc-flow", style: { padding: "var(--space-7) var(--layout-gutter)" } }, kids(comp, ctx, depth)));
  };
  C.Stack = function (comp, ctx, depth) {
    var dir = pick(comp.direction, ["vertical", "horizontal"], "vertical");
    return h("div", { style: { display: "flex", flexDirection: dir === "vertical" ? "column" : "row", flexWrap: dir === "vertical" ? "nowrap" : "wrap", alignItems: dir === "vertical" ? "stretch" : "center", gap: "var(--" + pick(comp.gap, GAPS, "space-4") + ")" } }, kids(comp, ctx, depth));
  };
  var TEXT_STYLE = {
    display: { font: "700 min(10.4vw, clamp(2.4rem, 5vw, 4.4rem))/0.94 var(--font-display)", letterSpacing: "-0.04em", textTransform: "uppercase", margin: 0 },
    heading: { font: "700 1.7rem/1.2 var(--font-display)", letterSpacing: "-0.02em", textTransform: "uppercase", margin: 0 },
    lead: { font: "400 1.22rem/1.58 var(--font-body)", margin: 0, maxWidth: "520px" },
    body: { font: "400 1rem/1.55 var(--font-body)", margin: 0, maxWidth: "620px" },
    caption: { font: "400 0.88rem/1.55 var(--font-body)", margin: 0, color: "var(--vc-fg-muted)" },
    mono: { font: "400 0.91rem/1.5 var(--font-mono)", margin: 0, overflowWrap: "anywhere" }
  };
  C.Text = function (comp, ctx) {
    var v = pick(comp.variant, TEXT_VARIANTS, "body"), text = str(comp.text, ctx.data);
    if (v === "eyebrow") return h("p", { className: "vc-kicker" }, text);
    var tag = v === "display" ? "h2" : v === "heading" ? "h3" : "p";
    return h(tag, { style: TEXT_STYLE[v] }, text);
  };
  C.Button = function (comp, ctx) {
    var pressed = comp.pressed === undefined ? undefined : !!val(comp.pressed, ctx.data);
    return h("button", { type: "button", className: "vc-button", "data-vc-variant": comp.variant === "accent" ? "accent" : undefined, "aria-pressed": pressed, onClick: function () { dispatch(comp.action, ctx, comp.id); } }, str(comp.label, ctx.data));
  };
  C.TextAction = function (comp, ctx) {
    return h("a", { className: "vc-link-arrow", href: "#", target: comp.external ? "_blank" : undefined, rel: comp.external ? "noopener noreferrer" : undefined, onClick: function (e) { e.preventDefault(); dispatch(comp.action, ctx, comp.id); } }, str(comp.label, ctx.data));
  };
  C.Status = function (comp) {
    var s = comp.status;
    if (!STATUS[s]) { warn("Status value not in the fixed list: " + s); return null; }
    return h("span", { className: "vc-status", "data-status": s }, STATUS[s]);
  };
  C.Tile = function (comp, ctx) {
    var s = STATUS[comp.status] ? comp.status : null;
    return h("div", { className: "vc-rule-grid", style: { gridTemplateColumns: "minmax(0, 1fr)" } },
      h("article", { className: "vc-tile" },
        h("span", { className: "vc-meta" }, str(comp.meta, ctx.data)),
        h("h3", null, str(comp.title, ctx.data)),
        comp.body ? h("p", null, str(comp.body, ctx.data)) : null,
        s ? h("p", { style: { marginTop: "16px" } }, h("span", { className: "vc-status", "data-status": s }, STATUS[s])) : null,
        comp.action ? h("a", { className: "vc-link-arrow vc-tile-action", href: "#", onClick: function (e) { e.preventDefault(); dispatch(comp.action, ctx, comp.id); } }, str(comp.actionLabel, ctx.data) || "Open") : null));
  };
  C.Field = function (comp, ctx) {
    var id = ctx.surfaceId + "-" + comp.id, err = str(comp.error, ctx.data), path = bindPath(comp.value);
    return h("div", { className: "vc-field" },
      h("label", { htmlFor: id }, str(comp.label, ctx.data)),
      h("input", { id: id, value: str(comp.value, ctx.data), spellCheck: false, autoComplete: "off", "aria-invalid": err ? "true" : undefined, "aria-describedby": id + "-h " + id + "-e",
        onChange: function (e) { if (path) ctx.store.setData(ctx.surfaceId, path, e.target.value); } }),
      comp.hint ? h("p", { className: "vc-field-hint", id: id + "-h" }, str(comp.hint, ctx.data)) : null,
      h("p", { className: "vc-field-error", id: id + "-e", "aria-live": "polite" }, err));
  };
  C.Readout = function (comp, ctx) {
    var unit = str(comp.unit, ctx.data);
    return h("div", { className: "vc-readout-grid", "aria-live": "polite", style: { gridTemplateColumns: "minmax(0, 1fr)" } },
      h("div", { className: "vc-readout", style: { borderRight: 0, paddingLeft: 0 } },
        h("strong", { className: "vc-readout-value" }, str(comp.value, ctx.data), unit ? h("span", { className: "vc-readout-unit" }, unit) : null),
        h("span", { className: "vc-readout-label" }, str(comp.label, ctx.data))));
  };
  C.AgentState = function (comp) {
    var s = comp.state;
    if (!STATE[s]) { warn("AgentState value not in the fixed list: " + s); return null; }
    return h("span", { className: "vc-agent-state", "data-state": s, role: "status" }, STATE[s]);
  };
  C.AgentPlan = function (comp, ctx, depth) { return h("ol", { className: "vc-plan" }, kids(comp, ctx, depth)); };
  C.PlanStep = function (comp, ctx) {
    var s = pick(comp.state, Object.keys(STATE), "thinking");
    return h("li", { className: "vc-plan-step", "aria-current": val(comp.current, ctx.data) ? "step" : undefined },
      h("span", { className: "vc-plan-num" }, String(comp.number || "")),
      h("div", null, h("h3", null, str(comp.title, ctx.data)), comp.note ? h("p", null, str(comp.note, ctx.data)) : null),
      h("span", { className: "vc-agent-state", "data-state": s }, STATE[s]));
  };
  C.ToolCall = function (comp, ctx) {
    var s = pick(comp.state, Object.keys(STATE), "done"), args = str(comp.args, ctx.data), result = str(comp.result, ctx.data);
    return h("div", { className: "vc-tool" },
      h("span", { className: "vc-tool-name" }, str(comp.name, ctx.data)),
      h("span", { className: "vc-agent-state", "data-state": s }, STATE[s]),
      args ? h("pre", { className: "vc-tool-args" }, args) : null,
      result ? h("p", { className: "vc-tool-result" }, result) : null);
  };
  function Gate(props) {
    var comp = props.comp, ctx = props.ctx, d = ctx.data;
    var reversible = !!val(comp.reversible, d), declineRef = React.useRef(null);
    var canApprove = !!(comp.approve && comp.approve.event); /* the approve action must be an event */
    React.useEffect(function () { if (!reversible && ctx.focusGate && declineRef.current) declineRef.current.focus(); }, []);
    if (comp.approve && !comp.approve.event) warn("ApprovalGate approve action must be an event; functionCall refused.");
    var tid = ctx.surfaceId + "-" + comp.id + "-t";
    return h("div", { className: "vc-gate", role: "group", "aria-labelledby": tid },
      h("span", { className: "vc-meta" }, "Needs your approval"),
      h("h3", { id: tid }, str(comp.action, d)),
      h("dl", null,
        h("dt", null, "Reaches"), h("dd", null, str(comp.reaches, d)),
        h("dt", null, "Undo"), h("dd", null, str(comp.undoNote, d) || (reversible ? "Can be undone." : "Cannot be undone.")),
        comp.draftNote ? h("dt", null, "Agent draft") : null, comp.draftNote ? h("dd", null, str(comp.draftNote, d)) : null),
      h("div", { className: "vc-gate-actions" },
        h("button", { type: "button", className: "vc-button", "data-vc-variant": "accent", disabled: !canApprove, onClick: function () { dispatch(comp.approve, ctx, comp.id); } }, str(comp.approveLabel, d) || "Approve"),
        h("button", { type: "button", className: "vc-button", ref: declineRef, onClick: function () { dispatch(comp.decline, ctx, comp.id); } }, str(comp.declineLabel, d) || "Not now")));
  }
  C.ApprovalGate = function (comp, ctx) { return h(Gate, { comp: comp, ctx: ctx }); };


  /* ---- product components: Select, Choice, Calendar, Table, Tabs, Notice ---- */
  function opts(list) {
    return (Array.isArray(list) ? list : []).filter(function (o) { return o && typeof o.label === "string" && typeof o.value === "string"; });
  }
  C.Select = function (comp, ctx) {
    var id = ctx.surfaceId + "-" + comp.id, err = str(comp.error, ctx.data), path = bindPath(comp.value);
    return h("div", { className: "vc-field" },
      h("label", { htmlFor: id }, str(comp.label, ctx.data)),
      h("select", { id: id, value: str(comp.value, ctx.data), "aria-invalid": err ? "true" : undefined, "aria-describedby": id + "-h " + id + "-e",
        onChange: function (e) { if (path) ctx.store.setData(ctx.surfaceId, path, e.target.value); } },
        opts(comp.options).map(function (o) { return h("option", { key: o.value, value: o.value }, o.label); })),
      comp.hint ? h("p", { className: "vc-field-hint", id: id + "-h" }, str(comp.hint, ctx.data)) : null,
      h("p", { className: "vc-field-error", id: id + "-e", "aria-live": "polite" }, err));
  };
  C.Choice = function (comp, ctx) {
    var multi = comp.variant === "multipleSelection", path = bindPath(comp.value), name = ctx.surfaceId + "-" + comp.id;
    var cur = val(comp.value, ctx.data); cur = Array.isArray(cur) ? cur : [];
    return h("fieldset", { className: "vc-choice-group" },
      h("legend", null, str(comp.label, ctx.data)),
      opts(comp.options).map(function (o) {
        var on = cur.indexOf(o.value) >= 0;
        return h("label", { className: "vc-choice", key: o.value },
          h("input", { type: multi ? "checkbox" : "radio", name: name, checked: on, disabled: !!o.disabled,
            onChange: function () {
              if (!path) return;
              var next = multi ? (on ? cur.filter(function (x) { return x !== o.value; }) : cur.concat(o.value)) : [o.value];
              ctx.store.setData(ctx.surfaceId, path, next);
            } }), " " + o.label);
      }));
  };

  var FM = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
  var FL = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function parseIso(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null; }
  function toIso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function Calendar(props) {
    var comp = props.comp, ctx = props.ctx, path = bindPath(comp.value);
    var rawVal = str(comp.value, ctx.data), selected = parseIso(rawVal), today = new Date();
    var init = selected || today;
    var st = React.useState({ view: new Date(init.getFullYear(), init.getMonth(), 1), focus: init }), state = st[0], setState = st[1];
    var bodyRef = React.useRef(null), moveFocus = React.useRef(false);
    React.useEffect(function () {
      if (moveFocus.current && bodyRef.current) { var b = bodyRef.current.querySelector('button[tabindex="0"]'); if (b) b.focus(); moveFocus.current = false; }
    });
    function go(d, focus) { moveFocus.current = !!focus; setState({ view: new Date(d.getFullYear(), d.getMonth(), 1), focus: d }); }
    function month(delta) { var v = new Date(state.view.getFullYear(), state.view.getMonth() + delta, 1); setState({ view: v, focus: new Date(v) }); }
    var first = new Date(state.view.getFullYear(), state.view.getMonth(), 1), off = (first.getDay() + 6) % 7;
    var rows = [];
    for (var r = 0; r < 6; r++) {
      var cells = [];
      for (var c = 0; c < 7; c++) {
        (function (d) {
          cells.push(h("td", { key: c, role: "gridcell" },
            h("button", { type: "button", tabIndex: sameDay(d, state.focus) ? 0 : -1, "aria-label": FL.format(d),
              "data-outside": d.getMonth() !== state.view.getMonth() ? "" : undefined,
              "aria-selected": selected && sameDay(d, selected) ? "true" : "false", "aria-current": sameDay(d, today) ? "date" : undefined,
              onClick: function () { if (path) ctx.store.setData(ctx.surfaceId, path, toIso(d)); go(d, true); } }, d.getDate())));
        })(new Date(state.view.getFullYear(), state.view.getMonth(), 1 - off + r * 7 + c));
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
    var label = str(comp.label, ctx.data) || "Choose a date";
    return h("div", null,
      h("div", { className: "vc-calendar" },
        h("div", { className: "vc-calendar-head" },
          h("button", { type: "button", className: "vc-calendar-nav", "aria-label": "Previous month", onClick: function () { month(-1); } }, "\u2190"),
          h("h3", { className: "vc-calendar-title", "aria-live": "polite" }, FM.format(state.view)),
          h("button", { type: "button", className: "vc-calendar-nav", "aria-label": "Next month", onClick: function () { month(1); } }, "\u2192")),
        h("table", { role: "grid", "aria-label": label },
          h("thead", null, h("tr", null, ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(function (w, i) { return h("th", { key: i }, w); }))),
          h("tbody", { ref: bodyRef, onKeyDown: onKey }, rows))),
      h("p", { className: "vc-field-hint", style: { margin: "10px 0 0", color: "var(--vc-fg-muted)", fontSize: ".88rem" }, "aria-live": "polite" }, selected ? "Chosen: " + FL.format(selected) : (rawVal ? "That date is not valid." : "No date chosen.")));
  }
  C.Calendar = function (comp, ctx) { return h(Calendar, { comp: comp, ctx: ctx }); };

  C.Table = function (comp, ctx) {
    var cols = (Array.isArray(comp.columns) ? comp.columns : []).filter(function (c) { return c && typeof c.key === "string"; });
    var rows = Array.isArray(comp.rows) ? comp.rows : [];
    return h("div", { className: "vc-table-wrap", tabIndex: 0, role: "region", "aria-label": str(comp.caption, ctx.data) || "Table" },
      h("table", { className: "vc-table" },
        comp.caption ? h("caption", null, str(comp.caption, ctx.data)) : null,
        h("thead", null, h("tr", null, cols.map(function (c) { return h("th", { key: c.key, scope: "col", "data-num": c.type === "number" ? "" : undefined }, String(c.label || "")); }))),
        h("tbody", null, rows.map(function (row, i) {
          return h("tr", { key: i }, cols.map(function (c, j) {
            var v = str(row && row[c.key], ctx.data);
            var inner = c.type === "status" && STATUS[v] ? h("span", { className: "vc-status", "data-status": v }, STATUS[v]) : v;
            if (c.type === "status" && !STATUS[v] && v) warn("Table status not in the fixed list: " + v);
            if (j === 0 && comp.rowHeader !== false) return h("th", { key: c.key, scope: "row" }, inner);
            return h("td", { key: c.key, "data-num": c.type === "number" ? "" : undefined }, inner);
          }));
        }))));
  };

  function Tabs(props) {
    var comp = props.comp, ctx = props.ctx, depth = props.depth;
    var tabs = (Array.isArray(comp.tabs) ? comp.tabs : []).filter(function (t) { return t && typeof t.title === "string" && typeof t.child === "string"; });
    var st = React.useState(0), idx = Math.min(st[0], Math.max(tabs.length - 1, 0)), setIdx = st[1];
    var refs = React.useRef([]), focusNext = React.useRef(false), uid = ctx.surfaceId + "-" + comp.id;
    React.useEffect(function () { if (focusNext.current && refs.current[idx]) { refs.current[idx].focus(); focusNext.current = false; } });
    function onKey(e, i) {
      var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault(); focusNext.current = true; setIdx((n + tabs.length) % tabs.length);
    }
    return h("div", { className: "vc-tabs" },
      h("div", { role: "tablist", "aria-label": str(comp.label, ctx.data) || undefined },
        tabs.map(function (t, i) {
          return h("button", { key: i, type: "button", role: "tab", className: "vc-tab", id: uid + "-t" + i, "aria-controls": uid + "-p" + i, "aria-selected": i === idx, tabIndex: i === idx ? 0 : -1,
            ref: function (el) { refs.current[i] = el; }, onClick: function () { setIdx(i); }, onKeyDown: function (e) { onKey(e, i); } }, t.title);
        })),
      tabs.map(function (t, i) {
        return h("div", { key: i, role: "tabpanel", className: "vc-tabpanel", id: uid + "-p" + i, "aria-labelledby": uid + "-t" + i, hidden: i !== idx }, i === idx ? renderNode(t.child, ctx, depth + 1) : null);
      }));
  }
  C.Tabs = function (comp, ctx, depth) { return h(Tabs, { comp: comp, ctx: ctx, depth: depth }); };

  function Notice(props) {
    var comp = props.comp, ctx = props.ctx, st = React.useState(false), gone = st[0], setGone = st[1];
    if (gone) return null;
    var error = comp.tone === "error";
    return h("div", { className: "vc-notice", role: error ? "alert" : "status", "data-tone": error ? "error" : undefined },
      h("span", { className: "vc-notice-meta" }, str(comp.title, ctx.data) || (error ? "Error" : "Notice")),
      h("p", null, str(comp.text, ctx.data)),
      h("button", { type: "button", className: "vc-notice-close", onClick: function () { setGone(true); dispatch(comp.dismiss, ctx, comp.id); } }, "Close"));
  }
  C.Notice = function (comp, ctx) { return h(Notice, { comp: comp, ctx: ctx }); };

  function renderNode(id, ctx, depth) {
    if (depth > MAX_DEPTH) { warn("Depth limit reached at " + id); return null; }
    var comp = ctx.components[id];
    if (!comp) return null;
    var fn = C[comp.component];
    if (!fn || !Object.prototype.hasOwnProperty.call(C, comp.component)) { warn("Dropped component not in the catalog: " + comp.component); return null; }
    var node = fn(comp, ctx, depth);
    return node ? h(React.Fragment, { key: id }, node) : null;
  }

  function Surface(props) {
    var store = props.store, id = props.surfaceId;
    React.useSyncExternalStore(store.subscribe, store.version);
    var s = store.get(id);
    if (!s) return null;
    var ctx = { store: store, surfaceId: id, components: s.components, data: s.data, onEvent: props.onEvent, focusGate: props.focusGate !== false };
    return renderNode(props.root || "root", ctx, 0);
  }

  function mount(container, store, options) {
    var root = ReactDOM.createRoot(container);
    root.render(h(Surface, { store: store, surfaceId: options.surfaceId, onEvent: options.onEvent, focusGate: options.focusGate }));
    return root;
  }

  window.VCA2UI = { CATALOG_ID: CATALOG_ID, createStore: createStore, Surface: Surface, mount: mount };
})();
