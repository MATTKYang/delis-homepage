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

    $("#overall").hidden = false;
    $("#overall-pct").textContent = s.overall;
    var meter = $("#overall-meter"); meter.setAttribute("aria-valuenow", s.overall);
    requestAnimationFrame(function () { meter.firstElementChild.style.width = s.overall + "%"; });
    var j = s.jobs || {};
    $("#jobs").textContent = "Cluster right now: " + (j.running || 0) + " jobs running, " + (j.queued || 0) + " waiting in the queue.";

    var box = $("#exps"); box.innerHTML = "";
    (s.experiments || []).forEach(function (x) {
      var card = el("article", "exp");
      var st = (x.stages || []).map(function (g) {
        return '<li class="stage is-' + esc(g.state) + '"><span class="stage__dot" aria-hidden="true"></span><span>' + esc(g.name) +
          (g.state === "active" ? '<span class="tag">in progress</span>' : "") +
          '<span class="visually-hidden"> (' + (g.state === "done" ? "finished" : g.state === "active" ? "in progress" : "not started") + ")</span>" +
          (g.detail ? "<small>" + esc(g.detail) + "</small>" : "") + "</span></li>";
      }).join("");
      card.innerHTML = '<div class="exp__top"><h3>' + esc(x.name) + '</h3><span class="exp__pct">' + esc(x.progress) + '%</span></div>' +
        '<p class="exp__what">' + esc(x.what) + "</p>" +
        '<div class="meter" role="progressbar" aria-label="' + esc(x.name) + ' progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + esc(x.progress) + '"><span style="width:' + Number(x.progress) + '%"></span></div>' +
        '<ol class="stages">' + st + "</ol>" +
        (x.now ? '<p class="exp__now"><b>Now</b>' + esc(x.now) + "</p>" : "");
      box.appendChild(card);
    });

    var tl = $("#timeline"); tl.innerHTML = "";
    (s.next || []).forEach(function (n) {
      var li = el("li", n.now ? "is-now" : "");
      li.innerHTML = '<span class="when">' + esc(n.when) + "</span><h3>" + esc(n.title) + "</h3><p>" + esc(n.text) + "</p>";
      tl.appendChild(li);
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
