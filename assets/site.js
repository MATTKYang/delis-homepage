// DeLIS homepage: static result charts + live status from status.json (refreshed every 5 minutes).
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };

  // ---- Chart 1: right calls on rare hinges (Tier-1, all six test worlds, rare = reach <= 3%) ----
  var methods = [
    ["No training, rules in the prompt", 52.8, "The base model with the written rules in its instructions."],
    ["Trained on one simulator", 51.7, "Standard practice: learn from one simulator's behaviour."],
    ["Normal starts, pass/fail filter", 72.8, "Many simulators, keep conversations that ended well."],
    ["Normal starts, DeLIS grading", 80.2, "Many simulators, every turn graded by the exact teacher."],
    ["Hinge restarts, pass/fail filter", 86.1, "Restart at open details, keep conversations that ended well."],
    ["DeLIS: hinge restarts + grading", 96.2, "Both ingredients together.", true]
  ];
  var bars = $("#chart-methods"), tbody = $("#table-methods tbody");
  methods.forEach(function (m) {
    var b = el("div", "bar" + (m[3] ? " is-key" : ""));
    b.tabIndex = 0;
    b.setAttribute("aria-label", m[0] + ": " + m[1] + "% right calls");
    b.innerHTML = '<span class="bar__label">' + esc(m[0]) + '</span><span class="bar__track"><span class="bar__fill" style="width:' + m[1] + '%"></span><span class="bar__val" style="left:' + m[1] + '%">' + m[1].toFixed(0) + '%</span></span><span class="tip" role="tooltip">' + esc(m[2]) + " " + m[1].toFixed(1) + "% right calls.</span>";
    bars.appendChild(b);
    var tr = el("tr"); tr.innerHTML = "<td>" + esc(m[0]) + "</td><td>" + m[1].toFixed(1) + "%</td>"; tbody.appendChild(tr);
  });

  // ---- Chart 2: DeLIS gain over the best standard method, by rarity bin ----
  var gains = [["Common", "met in over 30% of conversations", 0.0, null], ["Uncommon", "3 to 25%", 3.2, null], ["Rare", "under 3%", 16.0, [9.1, 23.7]]];
  var cols = $("#chart-gain"), max = 26;
  gains.forEach(function (g) {
    var c = el("div", "col"); c.tabIndex = 0;
    c.setAttribute("aria-label", g[0] + " hinges: gain " + g[2] + " points");
    var h = Math.max(g[2] / max * 100, 1);
    var html = '<span class="col__val">+' + g[2].toFixed(g[2] ? 1 : 0) + '</span><span class="col__fill" style="height:' + h + '%"></span>';
    if (g[3]) html += '<span class="col__ci" style="bottom:' + (g[3][0] / max * 100) + '%;height:' + ((g[3][1] - g[3][0]) / max * 100) + '%"></span>';
    html += '<span class="tip" role="tooltip">' + esc(g[0]) + " hinges (" + esc(g[1]) + "): +" + g[2].toFixed(1) + " points" + (g[3] ? ", 95% interval " + g[3][0] + " to " + g[3][1] : "") + ".</span>";
    c.innerHTML = html; cols.appendChild(c);
  });
  var lab = el("div", "col-labels");
  gains.forEach(function (g) { lab.appendChild(el("span", "", esc(g[0]) + "<br><small>" + esc(g[1]) + "</small>")); });
  cols.after(lab);

  // ---- Live status ----
  function ago(iso) {
    var t = Date.parse(iso); if (!t) return "";
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return "just now"; if (m < 60) return m + " min ago";
    var h = Math.round(m / 60); if (h < 48) return h + " h ago";
    return Math.round(h / 24) + " days ago";
  }
  function render(s) {
    var when = new Date(s.updated);
    $("#updated").textContent = "Updated " + ago(s.updated) + " · " + when.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dubai" }) + " UAE time";
    var pill = $("#live-pill"), fresh = (Date.now() - Date.parse(s.updated)) < 3 * 3600e3;
    pill.classList.toggle("is-live", fresh);
    pill.querySelector("span").textContent = fresh ? "Live · " + ago(s.updated) : "Last update " + ago(s.updated);

    var ICON = {
      done: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>',
      active: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3"/></svg>',
      todo: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2"/></svg>'
    };
    var WORD = { done: "finished", active: "in progress", todo: "not started" };

    // ---- project phases: one segment per phase, the current one marked ----
    var phases = s.phases || [];
    $("#roadmap").hidden = !phases.length;
    var pl = $("#phases"); pl.innerHTML = "";
    phases.forEach(function (ph, k) {
      var st = ph.state === "done" || ph.state === "active" ? ph.state : "todo";
      var li = el("li", "phase is-" + st);
      if (st === "active") li.setAttribute("aria-current", "step");
      li.innerHTML = '<span class="phase__seg" aria-hidden="true"></span>' +
        '<span class="phase__head"><span class="phase__icon">' + ICON[st] + '</span><span class="phase__n">' + (k + 1) + "</span>" +
        (st === "active" ? '<span class="tag">We are here</span>' : "") + "</span>" +
        "<h3>" + esc(ph.name) + "</h3><p>" + esc(ph.when) + '<span class="visually-hidden"> · ' + WORD[st] + "</span></p>";
      pl.appendChild(li);
    });
    var j = s.jobs || {};
    var busy = (j.running || 0) + (j.queued || 0) > 0;
    $("#jobs").classList.toggle("is-busy", busy);
    $("#jobs span").textContent = busy ? "On the cluster right now: " + (j.running || 0) + " running, " + (j.queued || 0) + " waiting in the queue."
      : "No jobs on the cluster right now.";

    // ---- experiments: a segmented bar, one segment per stage ----
    var box = $("#exps"); box.innerHTML = "";
    (s.experiments || []).forEach(function (x) {
      var stages = x.stages || [];
      var nDone = stages.filter(function (g) { return g.state === "done"; }).length;
      var nAct = stages.filter(function (g) { return g.state === "active"; }).length;
      var card = el("article", "exp" + (nAct ? " is-active" : ""));
      var segs = stages.map(function (g) { return '<i class="is-' + esc(g.state) + '"></i>'; }).join("");
      var count = nDone + " of " + stages.length + " stages finished" + (nAct ? ", " + nAct + " in progress" : "");
      var st = stages.map(function (g) {
        var state = g.state === "done" || g.state === "active" ? g.state : "todo";
        return '<li class="stage is-' + state + '"><span class="stage__icon">' + ICON[state] + "</span><span>" + esc(g.name) +
          (state === "active" ? '<span class="tag">in progress</span>' : "") +
          '<span class="visually-hidden"> (' + WORD[state] + ")</span>" +
          (g.detail ? "<small>" + esc(g.detail) + "</small>" : "") + "</span></li>";
      }).join("");
      card.innerHTML = '<div class="exp__top"><h3>' + esc(x.name) + "</h3>" +
        (x.badge ? '<span class="badge">' + esc(x.badge) + "</span>" : "") + "</div>" +
        '<p class="exp__what">' + esc(x.what) + "</p>" +
        '<div class="segbar" role="img" aria-label="' + esc(count) + '">' + segs + "</div>" +
        '<p class="segcount">' + esc(count) + "</p>" +
        '<ol class="stages">' + st + "</ol>" +
        (x.now ? '<p class="exp__now"><b>Now</b>' + esc(x.now) + "</p>" : "");
      box.appendChild(card);
    });

    // ---- plan board: just finished / now / next / later ----
    var COLS = [["done", "Just finished"], ["now", "Now"], ["next", "Next"], ["later", "Later"]];
    var items = (s.next || []).map(function (n) {
      return Object.assign({ status: n.status || (n.now ? "now" : "next") }, n);
    });
    var board = $("#board"); board.innerHTML = "";
    COLS.forEach(function (c) {
      var mine = items.filter(function (n) { return n.status === c[0]; });
      if (!mine.length) return;
      var col = el("section", "col-plan is-" + c[0]);
      col.setAttribute("aria-label", c[1]);
      col.innerHTML = '<h3 class="col-plan__head"><span>' + c[1] + '</span><span class="col-plan__n">' + mine.length + "</span></h3>" +
        '<ol class="col-plan__list">' + mine.map(function (n) {
          return '<li class="task"><span class="task__when">' + esc(n.when) + "</span><h4>" + esc(n.title) + "</h4><p>" + esc(n.text) + "</p></li>";
        }).join("") + "</ol>";
      board.appendChild(col);
    });
  }
  function load() {
    fetch("status.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(render)
      .catch(function () { $("#updated").textContent = "The live status could not be loaded right now. Try again in a minute."; });
  }
  load();
  setInterval(load, 5 * 60 * 1000);
})();
