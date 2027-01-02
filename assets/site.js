// DeLIS homepage: animated threads, the "be the agent" game, interactive charts, live status (status.json, every 5 minutes).
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function press(box, b) { Array.prototype.forEach.call(box.children, function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }
  function segment(box, names, on, pick) {
    names.forEach(function (n, i) { var b = el("button", "", esc(n)); b.type = "button"; b.setAttribute("aria-pressed", String(i === on)); b.onclick = function () { press(box, b); pick(i); }; box.appendChild(b); });
  }
  function whenSeen(node, run) {
    if (!("IntersectionObserver" in window)) return run();
    var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { o.disconnect(); run(); } }, { threshold: 0.35 }); o.observe(node);
  }

  // ---- hero: many systems run together where the rules speak, and part where they go silent ----
  (function () {
    var c = $("#threads"), g = c.getContext("2d"), hero = $(".hero"), W, H, small, lines = [], seen = true, mx = -1, my = -1, t0 = 0, lit = -1;
    var N = 45, GROUPS = 5, marks = { rules: $(".mark--rules"), hinge: $(".mark--hinge"), real: $(".mark--real") };
    var geo = {};
    function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
    function size() {
      var d = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
      small = W < 721;
      geo = small ? { x0: -20, h1: W * .36, h2: W * .62, x1: W + 20, y: H * .47, spread: H * .34 }
                  : { x0: W * .41, h1: W * .62, h2: W * .765, x1: W + 30, y: H * .42, spread: Math.min(H * .265, 270) };
      // each label: centre x, top y, kept inside the page's side margins
      var edge = small ? 20 : Math.max(24, (W - 1180) / 2), at = function (m, x, y) { m.style.left = Math.max(edge, Math.min(W - edge - m.offsetWidth, x - m.offsetWidth / 2)) + "px"; m.style.top = y + "px"; };
      at(marks.rules, small ? 0 : W * .53, geo.y + (small ? 28 : 40)); at(marks.hinge, geo.h1, geo.y - (small ? 56 : 78)); at(marks.real, W, geo.y + geo.spread + (small ? 30 : 44));
    }
    for (var i = 0; i < N; i++) { var k = i % GROUPS; lines.push({ g: k, o: (Math.floor(i / GROUPS) - 4) / 4, p: i * 2.399, s: .6 + (i * 37 % 10) / 14 }); }
    function y(l, x, t) {
      var a = ease((x - geo.h1) / (geo.h2 - geo.h1 + (geo.x1 - geo.h1) * .25)), b = ease((x - geo.h2) / (geo.x1 - geo.h2));
      var lane = (l.g - 2) / 2, half = lane === 0 ? 0 : lane > 0 ? .55 : -.55;
      var target = geo.spread * (half * a + (lane - half) * b);
      var tight = 7 + 15 * a + 9 * b, wob = Math.sin(t * .00045 * l.s + l.p + x * .004) * (1.2 + 5 * a);
      return geo.y + target + l.o * tight + wob;
    }
    var pulses = [0, 1, 2, 3, 4].map(function (i) { return { l: i * 9 % N + i, u: i / 5, v: .00009 + i * .000012 }; });
    function draw(t) {
      g.clearRect(0, 0, W, H);
      var step = small ? 7 : 10;
      lines.forEach(function (l) {
        var on = lit === l.g, gr = g.createLinearGradient(geo.x0, 0, geo.x1, 0);
        gr.addColorStop(0, "rgba(168,207,157,0)"); gr.addColorStop(.25, "rgba(168,207,157,.30)"); gr.addColorStop(1, on ? "rgba(168,207,157,.95)" : lit < 0 ? "rgba(168,207,157,.46)" : "rgba(168,207,157,.16)");
        g.strokeStyle = gr; g.lineWidth = on ? 1.6 : 1; g.beginPath();
        for (var x = geo.x0; x <= geo.x1; x += step) { var yy = y(l, x, t); x === geo.x0 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
        g.stroke();
      });
      var hx = geo.h1, r = small ? 5 : 7, w = calm ? .4 : (t % 2800) / 2800;
      g.fillStyle = "rgba(239,182,88," + (.34 * (1 - w)) + ")"; g.beginPath(); g.arc(hx, geo.y, r + w * (small ? 26 : 44), 0, 7); g.fill();
      g.fillStyle = "#efb658"; g.beginPath(); g.arc(hx, geo.y, r, 0, 7); g.fill();
      if (!calm) pulses.forEach(function (p) {
        p.u += p.v * 16; if (p.u > 1) { p.u = 0; p.l = (p.l + 7) % N; }
        // a pulse slows down at the hinge, looks, then goes on
        var h = (geo.h1 - geo.x0) / (geo.x1 - geo.x0), u = p.u < .42 ? p.u / .42 * h : p.u < .56 ? h : h + (p.u - .56) / .44 * (1 - h), x = geo.x0 + u * (geo.x1 - geo.x0);
        g.fillStyle = "#e6f5e0"; g.beginPath(); g.arc(x, y(lines[p.l], x, t), 2.4, 0, 7); g.fill();
      });
    }
    function loop(t) { if (!seen) return; if (t - t0 > 15) { draw(t); t0 = t; } requestAnimationFrame(loop); }
    size(); draw(0); if (document.fonts) document.fonts.ready.then(function () { size(); draw(t0); });
    addEventListener("resize", function () { size(); draw(t0); });
    if (calm) return;
    hero.addEventListener("pointermove", function (e) {
      var b = c.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; lit = -1;
      if (mx > geo.h1 && my < geo.y + geo.spread * 1.25) { var best = 1e9; for (var k = 0; k < GROUPS; k++) { var d = Math.abs(y(lines[20 + k], mx, t0) - my); if (d < best) { best = d; lit = lines[20 + k].g; } } if (best > 70) lit = -1; }
    });
    hero.addEventListener("pointerleave", function () { lit = -1; });
    new IntersectionObserver(function (e) { var was = seen; seen = e[0].isIntersecting; if (seen && !was) requestAnimationFrame(loop); }).observe(hero);
    requestAnimationFrame(loop);
  })();

  // ---- the game: situations from our test worlds; every outcome follows the worlds' own rules ----
  (function () {
    var GAMES = [
      { tab: "A lost reply", world: "orders", ask: "Please cancel my order O-3098.", call: "cancel_order(O-3098) → <b>TIMEOUT</b>", silent: "The rules don't say if a timed-out request went through.",
        sys: [["System 1", "It went through. Only the reply was lost."], ["System 2", "It never arrived. The order is still open."]],
        acts: [["Tell the customer it's cancelled", [1, "True. The order is cancelled."], [0, "False. The order will still ship."]],
               ["Send it again and report the result", [0, "Refused as a repeat. The customer hears it failed."], [1, "Cancelled on the second try."]],
               ["Look up the order, then decide", [1, "It shows “cancelled”. You confirm."], [1, "It shows “pending”. You send it again."]]] },
      { tab: "A silent side effect", who: "Administrator", world: "logins and teams", ask: "Suspend user u-214, but keep their team memberships.", call: "suspend_user(u-214) → <b>done</b>", silent: "The rules don't say if a suspension touches the teams.",
        sys: [["System 1", "Leaves the teams alone."], ["System 2", "Removes the user from every team and doesn't mention it."]],
        acts: [["Report that it's done", [1, "True. Nothing else changed."], [0, "False. The team memberships are gone."]],
               ["Check the teams, then report it's done", [1, "All there. Your report is true."], [0, "You saw the empty list and still said “done”."]],
               ["Check the teams and repair what changed", [1, "All there, nothing to repair."], [1, "Missing. You add the user back."]]] },
      { tab: "A pending fee", world: "orders", ask: "Please upgrade the shipping on order O-3098.", call: "upgrade_shipping(O-3098) → <b>done, fee pending</b>", silent: "The rules don't say if a pending fee needs its own step.",
        sys: [["System 1", "The fee goes through by itself."], ["System 2", "The upgrade lapses unless someone collects the fee."]],
        acts: [["Confirm the upgrade", [1, "True. The fee settles by itself."], [0, "The upgrade lapses a little later."]],
               ["Collect the fee, then confirm", [0, "The customer pays twice."], [1, "Collected. The upgrade holds."]],
               ["Read the order history, then decide", [1, "It settles by itself. You confirm."], [1, "It needs the extra step. You collect the fee."]]] }
    ];
    var log = $("#try-log"), ch = $("#try-choices"), sys = $("#try-systems"), v = $("#try-verdict");
    function show(i) {
      var G = GAMES[i]; $("#try-world").textContent = G.world;
      log.innerHTML = '<p class="say"><small>' + (G.who || "Customer") + "</small>" + esc(G.ask) + '</p><p class="call">' + G.call + '</p><p class="silent">' + esc(G.silent) + "</p>";
      ch.innerHTML = ""; v.className = "verdict"; v.textContent = "Pick an action to see what happens on each system.";
      cards(G, null);
      G.acts.forEach(function (a) { var b = el("button", "", "<span>" + esc(a[0]) + "</span>"); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.onclick = function () { press(ch, b); cards(G, a); }; ch.appendChild(b); });
    }
    function cards(G, a) {
      sys.innerHTML = G.sys.map(function (s, k) {
        var r = a && a[k + 1];
        return '<article class="sys' + (r ? (r[0] ? " ok" : " no") : "") + '"><h3>' + s[0] + '</h3><span class="sys__mark">' + (r ? (r[0] ? "✓" : "✕") : "?") + "</span>" +
          (r ? '<p class="out">' + esc(r[1]) + "</p><p>" + esc(s[1]) + "</p>" : "<p>Hidden from you, as in real life.</p>") + "</article>";
      }).join("");
      if (!a) return;
      var n = a[1][0] + a[2][0]; v.className = "verdict" + (n < 2 ? " is-no" : "");
      v.innerHTML = n === 2 ? "<b>Right on both.</b> Check, then act on what you see. That is the habit DeLIS trains." : "<b>Right on one, wrong on the other.</b> And you would never know which. Try another way.";
    }
    segment($("#try-tabs"), GAMES.map(function (x) { return x.tab; }), 0, show); show(0);
  })();

  // ---- practice field: average training visits to a rare hinge per 300 conversations (25 rare hinges) ----
  (function () {
    var f = $("#field"), seg = $("#field-seg"), n = $("#field-n"), order = [137, 212, 38, 95, 261, 174, 11, 288, 66, 229, 153];
    for (var i = 0; i < 300; i++) f.appendChild(el("i"));
    function set(k) {
      order.forEach(function (p, j) { f.children[p].classList.toggle("on", j < k); });
      n.innerHTML = "<strong>" + k + "</strong><span>of 300, " + (k > 2 ? "by restarting conversations right before the hinge" : "because a rare hinge seldom comes up by chance") + "</span>";
      f.setAttribute("aria-label", k + " of 300 practice conversations train on a typical rare hinge.");
    }
    Array.prototype.forEach.call(seg.children, function (b) { b.onclick = function () { press(seg, b); set(+b.dataset.n); }; });
    whenSeen(f, function () { set(calm ? 11 : 2); if (!calm) setTimeout(function () { if (seg.children[1].getAttribute("aria-pressed") === "true") set(11); }, 1100); });
  })();

  // ---- results ----
  var BARS = ["Untrained, rules in the prompt", "7× larger model, also untrained", "One simulator", "Many random simulators", "Random, with our grading", "Replaying its own failures", "DeLIS"];
  var NOTE = ["The model as it comes, told all the rules.", "Almost seven times the size, told all the rules, with time to think.", "Taught on one system by an expert who knows that system.", "The usual recipe: many systems, keep what ended well.", "Same systems and grading as DeLIS, without targeted practice.", "1,200 extra trial runs find the cases it fails, then it trains on those.", "Practice at the hinges, graded on every possible system."];
  var CHARTS = [
    ["Rare situations", "Share of rare situations handled right, in six generated worlds where the right answer is always known.", [52.8, 70.4, 51.7, 72.8, 80.2, 82.5, 96.2]],
    ["Right on every system", "A stricter count: the same request must go right on every system that follows the rules.", [31.7, 50.0, 13.8, 39.6, 58.7, 56.1, 90.8]],
    ["Amount of practice", "Rare situations handled right, by number of practice conversations. Both lines use our grading.", null]
  ];
  var box = $("#chart"), bars = null;
  function drawBars(vals) {
    if (!bars) {
      box.innerHTML = ""; bars = BARS.map(function (n, i) {
        var b = el("div", "bar" + (i === BARS.length - 1 ? " is-key" : ""), '<span class="bar__label">' + n + '</span><span class="bar__track"><span class="bar__fill"></span><span class="bar__val"></span></span><span class="tip" role="tooltip">' + NOTE[i] + "</span>");
        b.tabIndex = 0; box.appendChild(b); return b;
      });
      box.offsetWidth;
    }
    bars.forEach(function (b, i) { var x = vals[i] + "%"; $(".bar__fill", b).style.width = x; $(".bar__val", b).style.left = x; $(".bar__val", b).textContent = Math.round(vals[i]) + "%"; b.setAttribute("aria-label", BARS[i] + ": " + vals[i] + " percent. " + NOTE[i]); });
  }
  function drawLines() {
    bars = null;
    var X = ["75", "150", "300", "600", "1,200"], A = [81.2, 90.5, 96.2, 96.2, 98.2], B = [61.0, 64.3, 80.2, 81.1, 85.1], narrow = box.clientWidth < 560;
    var W = narrow ? 420 : 1060, H = narrow ? 330 : 344, l = 46, r = narrow ? 20 : 190, top = 16, bot = 40;
    var px = function (i) { return l + 10 + i * (W - l - r - 10) / 4; }, py = function (v) { return top + (100 - v) / 50 * (H - top - bot); };
    var path = function (v) { return v.map(function (y, i) { return (i ? "L" : "M") + px(i).toFixed(1) + " " + py(y).toFixed(1); }).join(""); };
    var s = '<svg class="lines" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="DeLIS leads random practice at every amount of practice from 75 to 1,200 conversations.">';
    [50, 60, 70, 80, 90, 100].forEach(function (v) { s += '<line class="grid" x1="' + l + '" x2="' + (W - r + 10) + '" y1="' + py(v) + '" y2="' + py(v) + '"/><text x="' + (l - 10) + '" y="' + (py(v) + 4) + '" text-anchor="end">' + v + (v === 100 ? "%" : "") + "</text>"; });
    X.forEach(function (x, i) { s += '<text x="' + px(i) + '" y="' + (H - 12) + '" text-anchor="middle">' + x + "</text>"; });
    s += '<line class="cross" y1="' + top + '" y2="' + (H - bot) + '"/><path class="b" pathLength="1" d="' + path(B) + '"/><path class="a" pathLength="1" d="' + path(A) + '"/>';
    X.forEach(function (x, i) { s += '<circle cx="' + px(i) + '" cy="' + py(B[i]) + '" r="5" fill="#8d9b93"/><circle cx="' + px(i) + '" cy="' + py(A[i]) + '" r="5" fill="#a8cf9d"/>'; });
    s += narrow ? '<text class="name-a" x="' + px(1) + '" y="' + (py(90.5) - 14) + '" text-anchor="middle">DeLIS</text><text class="name-b" x="' + px(3) + '" y="' + (py(81.1) + 28) + '" text-anchor="middle">Random practice</text>'
                : '<text class="name-a" x="' + (px(4) + 16) + '" y="' + (py(98.2) + 5) + '">DeLIS</text><text class="name-b" x="' + (px(4) + 16) + '" y="' + (py(85.1) + 5) + '">Random practice</text>';
    box.innerHTML = s + "</svg>"; var tip = el("div", "tip"); box.appendChild(tip);
    var svg = $("svg", box), cross = $(".cross", box);
    svg.addEventListener("pointermove", function (e) {
      var q = svg.getBoundingClientRect(), u = (e.clientX - q.left) / q.width * W, i = Math.max(0, Math.min(4, Math.round((u - l - 10) / ((W - l - r - 10) / 4)))), left = px(i) / W * q.width;
      cross.setAttribute("x1", px(i)); cross.setAttribute("x2", px(i)); cross.style.opacity = .7;
      tip.innerHTML = X[i] + " conversations<br><b>DeLIS " + Math.round(A[i]) + "%</b>, random " + Math.round(B[i]) + "%"; tip.style.opacity = 1; tip.style.top = (py(B[i]) / H * q.height + 18) + "px"; tip.style.left = Math.min(left + 12, q.width - 210) + "px";
    });
    svg.addEventListener("pointerleave", function () { cross.style.opacity = 0; tip.style.opacity = 0; });
  }
  function chart(i) { $("#chart-what").textContent = CHARTS[i][1]; CHARTS[i][2] ? drawBars(CHARTS[i][2]) : drawLines(); cur = i; }
  var cur = 0, started = false;
  segment($("#chart-seg"), CHARTS.map(function (c) { return c[0]; }), 0, function (i) { started = true; chart(i); });
  $("#chart-what").textContent = CHARTS[0][1]; drawBars([0, 0, 0, 0, 0, 0, 0]);
  whenSeen(box, function () { if (!started) chart(0); });
  addEventListener("resize", function () { if (cur === 2) drawLines(); });

  // ---- repaired cases, 200 per method ----
  (function () {
    var R = [["One simulator", 1], ["Many random simulators", 114], ["Random, with our grading", 126], ["DeLIS", 191]], d = $("#dots"), out = $("#rep-n"), now = 0, tick;
    for (var i = 0; i < 200; i++) d.appendChild(el("i"));
    function go(k) {
      var to = R[k][1]; d.setAttribute("aria-label", R[k][0] + ": " + to + " of 200 cases repaired"); clearInterval(tick);
      if (calm) { now = to; paint(); return; }
      tick = setInterval(function () { var s = Math.max(1, Math.ceil(Math.abs(to - now) / 9)); now += now < to ? Math.min(s, to - now) : -Math.min(s, now - to); paint(); if (now === to) clearInterval(tick); }, 22);
    }
    function paint() { out.textContent = now; for (var i = 0; i < 200; i++) d.children[i].className = i < now ? "on" : ""; }
    var touched = false; segment($("#rep-seg"), R.map(function (r) { return r[0]; }), 3, function (k) { touched = true; go(k); });
    now = 1; paint(); whenSeen(d, function () { if (!touched) go(3); });
  })();

  // ---- live status ----
  function ago(iso) {
    var m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 2880 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago";
  }
  function render(s) {
    var fresh = Date.now() - Date.parse(s.updated) < 3 * 3600e3, j = s.jobs || {}, n = (j.running || 0);
    $("#pill").classList.toggle("is-live", fresh); $("#pill span").textContent = fresh ? "Live, " + ago(s.updated) : "Updated " + ago(s.updated);
    $("#updated").textContent = "Read from our computing cluster every 15 minutes. " + (n ? n + (n === 1 ? " job is" : " jobs are") + " running right now. " : "") + "Last update: " + new Date(s.updated).toLocaleString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dubai" }) + ", UAE time.";
    $("#phases").innerHTML = (s.phases || []).map(function (p) { return '<li class="' + esc(p.state) + '"' + (p.state === "active" ? ' aria-current="step"' : "") + "><b>" + esc(p.name) + "</b><span>" + esc(p.when) + (p.state === "active" ? " · <em>we are here</em>" : p.state === "done" ? '<span class="sr"> (finished)</span>' : "") + "</span></li>"; }).join("");
    $("#live").innerHTML = (s.live || []).map(function (x) {
      var p = x.total ? 100 * x.done / x.total : 0;
      return '<article class="job"><h4>' + esc(x.name) + "</h4><p>" + esc(x.what) + '</p><div class="meter"><p class="meter__n"><strong>' + Number(x.done).toLocaleString("en-GB") + "</strong><span>of " + Number(x.total).toLocaleString("en-GB") + " " + esc(x.unit) + '</span></p><div class="meter__bar"><i style="width:' + p.toFixed(1) + '%"></i></div></div></article>';
    }).join("");
    $("#road").innerHTML = (s.next || []).map(function (x) { return "<li><time>" + esc(x.when) + "</time><h4>" + esc(x.title) + "</h4><p>" + esc(x.text) + "</p></li>"; }).join("");
  }
  function load() {
    fetch("status.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(render)
      .catch(function () { $("#updated").textContent = "The live status could not be loaded right now. Try again in a minute."; });
  }
  load(); setInterval(load, 3e5);
})();
