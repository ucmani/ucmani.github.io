(function () {
  var SITE = window.SITE || {};
  var DRAFT = SITE.showPlaceholders !== false;
  var PROJECTS = (window.PROJECTS || []).filter(function (p) { return DRAFT || !p.sample; });
  var EDUCATION = window.EDUCATION || [];
  var SETUP = window.SETUP || [];
  var $ = function (s) { return document.querySelector(s); };

  var STATUSES = [
    { key: "in-use",   label: "In use",   note: "People rely on it today" },
    { key: "built",    label: "Built",    note: "Finished and working" },
    { key: "building", label: "Building", note: "Partly done, actively worked on" },
    { key: "learning", label: "Learning", note: "Built mainly to learn the skill" },
    { key: "planned",  label: "Planned",  note: "Designed, not started" }
  ];
  var byKey = {};
  STATUSES.forEach(function (s) { byKey[s.key] = s; });

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function pslug(p) { return p.slug || slug(p.title); }
  function storyUrl(p) { return "project.html?p=" + encodeURIComponent(pslug(p)); }
  function hasPage(p) { return p.page !== false; }
  function cardUrl(p) { return hasPage(p) ? storyUrl(p) : "index.html#p-" + pslug(p); }
  function rich(s) {
    return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }
  function ph(label) { return DRAFT ? '<span class="ph">' + esc(label) + "</span>" : ""; }

  /* ---------- Shared: theme, site details, favicon, contact, footer ---------- */

  // Optional pages: show their nav links when on; send visitors home when off
  var PAGES = SITE.pages || {};
  var thisPage = document.body.getAttribute("data-optional");
  if (thisPage && PAGES[thisPage] === false) { location.replace("index.html"); return; }
  document.querySelectorAll("nav [data-optional]").forEach(function (a) {
    if (PAGES[a.getAttribute("data-optional")] !== false) a.hidden = false;
  });

  var root = document.documentElement;
  var themeBtn = $(".theme");
  function syncThemeBtn() {
    themeBtn.setAttribute("aria-label", "Switch to " + (root.dataset.theme === "dark" ? "light" : "dark") + " theme");
  }
  themeBtn.addEventListener("click", function () {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    syncThemeBtn();
  });
  syncThemeBtn();

  document.querySelectorAll("[data-site]").forEach(function (el) {
    var key = el.getAttribute("data-site");
    var val = SITE[key];
    if (key === "resume") { if (val) { el.href = val; el.hidden = false; } return; }
    if (val) el.textContent = val;
  });
  if (SITE.name) document.title = document.title.replace(/^[^|]+\|/, SITE.name + " |");

  // Favicon: the same three-bar mark as the header
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0b0d0c"/>' +
    '<g fill="#e6e9e7"><rect x="8" y="8" width="3.2" height="16" rx="1.6"/><rect x="14.4" y="14" width="3.2" height="10" rx="1.6" opacity=".55"/>' +
    '<rect x="20.8" y="8" width="3.2" height="16" rx="1.6"/></g></svg>';
  var icon = document.createElement("link");
  icon.rel = "icon";
  icon.href = "data:image/svg+xml," + encodeURIComponent(svg);
  document.head.appendChild(icon);

  var contacts = [
    { label: "email", href: SITE.email ? "mailto:" + SITE.email : "" },
    { label: "github", href: SITE.github },
    { label: "linkedin", href: SITE.linkedin }
  ];
  document.querySelectorAll(".contact").forEach(function (ul) {
    ul.innerHTML = contacts.map(function (c) {
      if (c.href) return '<li><a href="' + esc(c.href) + '">' + c.label + "</a></li>";
      return DRAFT ? "<li>" + ph(c.label) + "</li>" : "";
    }).join("");
    var row = ul.closest(".facts > div");
    if (row && !ul.children.length && !SITE.resume) row.hidden = true;
  });

  var updated = $("[data-updated]");
  if (updated) {
    var d = new Date(document.lastModified);
    updated.dateTime = d.toISOString().slice(0, 10);
    updated.textContent = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }

  function statusTag(s) {
    return '<span class="status s-' + s.key + '" title="' + esc(s.note) + '"><span class="dot" aria-hidden="true"></span>' + s.label + "</span>";
  }

  /* ---------- Home: featured, projects, filter ---------- */

  var featuredEl = $(".featured");
  if (featuredEl) {
    featuredEl.innerHTML = PROJECTS.filter(function (p) { return p.featured; }).slice(0, 4).map(function (p) {
      var s = byKey[p.status] || STATUSES[4];
      return '<li><a href="' + cardUrl(p) + '"><span class="f-title">' + esc(p.title) + "</span>" +
        '<span class="f-arrow" aria-hidden="true">↗</span><span class="f-desc">' + esc(p.short || "") + "</span>" +
        statusTag(s) + "</a></li>";
    }).join("");
  }

  var list = $(".projects");
  if (list) {
    var order = STATUSES.map(function (s) { return s.key; });
    list.innerHTML = PROJECTS.slice().sort(function (a, b) {
      return order.indexOf(a.status) - order.indexOf(b.status);
    }).map(function (p) {
      var s = byKey[p.status] || STATUSES[4];
      var h = '<article class="project" id="p-' + pslug(p) + '" data-status="' + s.key + '">';
      h += '<div class="meta">' + statusTag(s);
      if (p.stack && p.stack.length) h += '<p class="stack">' + p.stack.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</p>";
      h += '</div><div class="body"><h3>' +
        (hasPage(p) ? '<a class="title-link" href="' + storyUrl(p) + '">' + esc(p.title) + "</a>" : esc(p.title)) + "</h3>";
      if (p.summary) h += '<p class="summary">' + rich(p.summary) + "</p>";
      if (hasPage(p)) h += '<p class="links"><a class="more" href="' + storyUrl(p) + '" aria-label="Read more about ' + esc(p.title) + '">Read more</a></p>';
      return h + "</div></article>";
    }).join("");

    var filter = $(".filter");
    var counts = {};
    PROJECTS.forEach(function (p) { counts[p.status] = (counts[p.status] || 0) + 1; });
    var buttons = [{ key: "all", label: "All", n: PROJECTS.length }].concat(
      STATUSES.filter(function (s) { return counts[s.key]; }).map(function (s) {
        return { key: s.key, label: s.label, n: counts[s.key], note: s.note };
      })
    );
    filter.innerHTML = buttons.map(function (b) {
      return '<button type="button" class="s-' + b.key + '" data-f="' + b.key + '" aria-pressed="' + (b.key === "all") + '"' +
        (b.note ? ' title="' + esc(b.note) + '"' : "") + ">" +
        (b.key !== "all" ? '<span class="dot" aria-hidden="true"></span>' : "") +
        esc(b.label) + ' <span class="n">' + b.n + "</span></button>";
    }).join("");
    filter.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var f = btn.getAttribute("data-f");
      filter.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      list.querySelectorAll(".project").forEach(function (el) {
        el.hidden = f !== "all" && el.getAttribute("data-status") !== f;
      });
    });
  }

  /* ---------- Project story page ---------- */

  var storyEl = $(".story");
  if (storyEl) {
    var pages = PROJECTS.filter(hasPage);
    var want = new URLSearchParams(location.search).get("p") || window.PREVIEW_SLUG;
    var idx = -1;
    pages.forEach(function (p, i) { if (pslug(p) === want) idx = i; });

    if (idx < 0) {
      document.title = (SITE.name || "Mani") + " | Project not found";
      storyEl.innerHTML = '<section class="page-intro"><h1>Project not found</h1>' +
        '<p class="intro">There\'s no project at this address. It may have been renamed.</p>' +
        '<p class="links"><a href="index.html#work">See all projects</a></p></section>';
    } else {
      var p = pages[idx];
      var s = byKey[p.status] || STATUSES[4];
      document.title = (SITE.name || "Mani") + " | " + p.title;
      var meta = document.querySelector('meta[name="description"]');
      if (meta && p.summary) meta.setAttribute("content", p.summary);

      var linkItem = function (l) {
        if (l.url && l.download) return '<a class="out" href="' + esc(l.url) + '" download>' + esc(l.label) + ' <span aria-hidden="true">↓</span></a>';
        return l.url ? '<a class="out" href="' + esc(l.url) + '">' + esc(l.label) + ' <span aria-hidden="true">↗</span></a>' : ph(l.label + " link");
      };
      var linkHtml = (p.links || []).map(linkItem).filter(Boolean).join("");

      var bullets = function (arr) {
        return arr && arr.length ? "<ul>" + arr.map(function (x) { return "<li>" + rich(x) + "</li>"; }).join("") + "</ul>" : "";
      };
      var para = function (t) {
        return [].concat(t || []).map(function (x) { return "<p>" + rich(x) + "</p>"; }).join("");
      };
      var table = function (t) {
        if (!t || !t.rows || !t.rows.length) return "";
        var head = (t.head || []).map(function (c) { return '<th scope="col">' + esc(c) + "</th>"; }).join("");
        var rows = t.rows.map(function (r) {
          return "<tr>" + r.map(function (c, i) {
            if (i === 0) return '<th scope="row">' + rich(c) + "</th>";
            return "<td>" + (/^TODO\b/.test(c) ? ph(c) : rich(c)) + "</td>";
          }).join("") + "</tr>";
        }).join("");
        return '<div class="story-table" tabindex="0" role="region" aria-label="' + esc(t.title || "Table") + '"><table>' +
          (head ? "<thead><tr>" + head + "</tr></thead>" : "") + "<tbody>" + rows + "</tbody></table></div>";
      };
      var groups = function (arr) {
        return (arr || []).map(function (g) {
          return '<div class="story-group">' + (g.title ? "<h3>" + esc(g.title) + "</h3>" : "") +
            para(g.text) + table(g.table) + bullets(g.points) + "</div>";
        }).join("");
      };

      // Loss-curve chart: reads rows of { step, train_loss, eval_loss } from a JSON or CSV file
      var chartHtml = function (c) {
        if (!c || !c.src) return "";
        return '<figure class="chart" data-src="' + esc(c.src) + '" data-title="' + esc(c.title || "Chart") + '">' +
          '<figcaption>' + esc(c.title || "Chart") + "</figcaption>" +
          '<div class="chart-body" role="img" aria-label="' + esc(c.title || "Chart") + ' (loading)">' + ph("Loading chart data") + "</div></figure>";
      };
      var linkRows = function (arr) {
        var rows = (arr || []).map(function (l) {
          var a = linkItem(l);
          return a ? "<li>" + a + (l.note ? '<span class="note">' + rich(l.note) + "</span>" : "") + "</li>" : "";
        }).join("");
        return rows ? '<ul class="story-links">' + rows + "</ul>" : "";
      };

      // Each project lists its own sections; any mix of text, points, table, groups and links
      var toc = [], used = {};
      var sectionHtml = function (sec) {
        var body = para(sec.text) + table(sec.table) + chartHtml(sec.chart) + bullets(sec.points) + groups(sec.groups) +
          linkRows(sec.links === true ? p.links : sec.links);
        if (!body) {
          if (!DRAFT || !sec.placeholder) return "";
          body = '<p class="story-ph">' + ph(sec.placeholder) + "</p>";
        }
        var id = "s-" + (slug(sec.title || "") || "section");
        used[id] = (used[id] || 0) + 1;
        if (used[id] > 1) id += "-" + used[id];
        toc.push({ id: id, title: sec.title || "" });
        return '<section class="story-part" id="' + id + '"><h2>' + esc(sec.title || "") + "</h2><div>" + body + "</div></section>";
      };

      var h = '<p class="back"><a href="index.html#work">All projects</a></p>';
      h += '<header class="story-head">' + statusTag(s) + "<h1>" + esc(p.title) + "</h1>";
      if (p.summary) h += '<p class="intro">' + rich(p.summary) + "</p>";
      if ((p.stack && p.stack.length) || linkHtml) {
        h += '<div class="story-meta">';
        if (p.stack && p.stack.length) h += '<p class="stack">' + p.stack.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</p>";
        if (linkHtml) h += '<p class="links">' + linkHtml + "</p>";
        h += "</div>";
      }
      h += "@@TOC@@</header>";
      h += (p.sections || []).map(sectionHtml).join("");
      h = h.replace("@@TOC@@", toc.length > 1
        ? '<ul class="story-toc" aria-label="On this page">' + toc.map(function (t) {
            return '<li><a href="#' + t.id + '">' + esc(t.title) + "</a></li>";
          }).join("") + "</ul>"
        : "");

      if (pages.length > 1) {
        var prev = pages[(idx - 1 + pages.length) % pages.length];
        var next = pages[(idx + 1) % pages.length];
        h += '<nav class="pager" aria-label="More projects">' +
          '<a href="' + storyUrl(prev) + '"><small>Previous</small>' + esc(prev.title) + "</a>" +
          '<a href="' + storyUrl(next) + '"><small>Next</small>' + esc(next.title) + "</a></nav>";
      }
      storyEl.innerHTML = h;
      storyEl.querySelectorAll(".chart").forEach(loadChart);
    }
  }

  function parseRows(text, src) {
    var rows;
    if (/\.csv(\?|$)/i.test(src)) {
      var lines = text.trim().split(/\r?\n/);
      var cols = lines.shift().split(",").map(function (x) { return x.trim(); });
      rows = lines.map(function (l) {
        var v = l.split(","), o = {};
        cols.forEach(function (c, i) { o[c] = v[i] === undefined || v[i].trim() === "" ? null : Number(v[i]); });
        return o;
      });
    } else {
      var j = JSON.parse(text);
      rows = Array.isArray(j) ? j : j.rows;
    }
    return (rows || []).filter(function (r) { return isFinite(r.step); });
  }

  function loadChart(fig) {
    var body = fig.querySelector(".chart-body");
    var title = fig.getAttribute("data-title");
    var todo = function (msg) {
      body.setAttribute("aria-label", title + " (no data yet)");
      body.innerHTML = ph(msg);
    };
    fetch(fig.getAttribute("data-src"), { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) {
        var rows = parseRows(t, fig.getAttribute("data-src"));
        if (!rows.length) { todo("TODO: loss curve (export step, train_loss, eval_loss from the Trainer log history)"); return; }
        drawLoss(body, rows, title);
      })
      .catch(function () { todo("TODO: loss curve data file could not be loaded"); });
  }

  function drawLoss(body, rows, title) {
    var W = 640, H = 300, m = { l: 44, r: 12, t: 12, b: 36 };
    var series = [
      { key: "train_loss", label: "Train", cls: "c-train" },
      { key: "eval_loss", label: "Eval", cls: "c-eval" }
    ].map(function (s) {
      s.pts = rows.filter(function (r) { return r[s.key] != null && isFinite(r[s.key]); })
        .map(function (r) { return [Number(r.step), Number(r[s.key])]; })
        .sort(function (a, b) { return a[0] - b[0]; });
      return s;
    }).filter(function (s) { return s.pts.length; });
    if (!series.length) { body.innerHTML = ph("TODO: loss curve has no loss values"); return; }
    var all = [].concat.apply([], series.map(function (s) { return s.pts; }));
    var x0 = Math.min.apply(null, all.map(function (p) { return p[0]; }));
    var x1 = Math.max.apply(null, all.map(function (p) { return p[0]; }));
    var ymin = Math.min.apply(null, all.map(function (p) { return p[1]; }));
    var ymax = Math.max.apply(null, all.map(function (p) { return p[1]; }));
    var yLo = Math.floor(ymin), yHi = Math.ceil(ymax); yHi = yLo + Math.max(1, Math.ceil((yHi - yLo) / 4)) * 4;
    if (x1 === x0) x1 = x0 + 1;
    var X = function (v) { return m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r); };
    var Y = function (v) { return H - m.b - (v - yLo) / (yHi - yLo) * (H - m.t - m.b); };
    var g = "";
    for (var i = 0; i <= 4; i++) {
      var yv = yLo + (yHi - yLo) * i / 4;
      g += '<line class="grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(yv) + '" y2="' + Y(yv) + '"/>' +
        '<text class="tick" x="' + (m.l - 6) + '" y="' + (Y(yv) + 3) + '" text-anchor="end">' + (Math.round(yv * 10) / 10) + "</text>";
      var xv = x0 + (x1 - x0) * i / 4;
      g += '<text class="tick" x="' + X(xv) + '" y="' + (H - m.b + 16) + '" text-anchor="middle">' + Math.round(xv) + "</text>";
    }
    g += '<text class="tick" x="' + ((W + m.l) / 2) + '" y="' + (H - 4) + '" text-anchor="middle">step</text>';
    series.forEach(function (s) {
      g += '<polyline class="line ' + s.cls + '" points="' + s.pts.map(function (p) { return X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join(" ") + '"/>';
      if (s.pts.length < 40) s.pts.forEach(function (p) { g += '<circle class="dot ' + s.cls + '" cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="2.5"/>'; });
    });
    var legend = '<p class="chart-legend">' + series.map(function (s) {
      return '<span><i class="' + s.cls + '" aria-hidden="true"></i>' + s.label + "</span>";
    }).join("") + "</p>";
    var summary = series.map(function (s) {
      var last = s.pts[s.pts.length - 1];
      return s.label.toLowerCase() + " loss " + last[1].toFixed(2) + " at step " + last[0];
    }).join("; ");
    body.setAttribute("aria-label", title + ": " + summary);
    body.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" focusable="false">' + g + "</svg>" + legend;
  }

  /* ---------- About: intro, photo, education ---------- */

  var headlineEl = $(".about-headline");
  if (headlineEl) {
    if (SITE.headline) {
      var hp = SITE.headline.split("|");
      headlineEl.innerHTML = esc(hp[0].trim()) +
        (hp.length > 1 ? '<span class="about-sub">' + esc(hp.slice(1).join("|").trim()) + "</span>" : "");
    } else if (DRAFT) headlineEl.innerHTML = ph("Headline: one line on what you do");
  }

  var introEl = $(".about-intro");
  if (introEl) {
    if (SITE.intro) introEl.innerHTML = rich(SITE.intro);
    else if (DRAFT) introEl.innerHTML = ph("Short introduction: who you are and what you do now");
    else introEl.hidden = true;
  }

  var portrait = $(".portrait");
  if (portrait) {
    if (SITE.photo) {
      portrait.innerHTML = '<img src="' + esc(SITE.photo) + '" alt="' + esc(SITE.name || "") + '">';
    } else if (DRAFT) {
      portrait.classList.add("photo-ph");
      portrait.innerHTML = ph("photos/me.jpg");
    } else {
      portrait.parentNode.hidden = true;
      $(".about-hero").classList.add("no-photo");
    }
  }

  var ABOUT = window.ABOUT || {};
  var fillSection = function (id, html, label) {
    var sec = document.getElementById(id);
    if (!sec) return null;
    if (html) return html;
    if (!DRAFT) { sec.hidden = true; return null; }
    return '<p class="story-ph">' + ph(label) + "</p>";
  };

  var bgEl = $(".about-bg");
  if (bgEl) {
    var bg = fillSection("background", (ABOUT.background || []).map(function (t) { return "<p>" + rich(t) + "</p>"; }).join(""), "Your story: where you've worked and where you're headed");
    if (bg) bgEl.innerHTML = bg;
  }

  var philEl = $(".philosophy");
  if (philEl) {
    var phil = fillSection("philosophy", (ABOUT.philosophy || []).map(function (x) {
      return '<div class="phil-item"><h3>' + esc(x.title) + "</h3><p>" + rich(x.text) + "</p></div>";
    }).join(""), "A few principles you work by");
    if (phil) philEl.innerHTML = phil;
  }

  var factsEl = $(".facts");
  if (factsEl) {
    var contactRow = factsEl.querySelector(".facts-contact");
    (ABOUT.work || []).forEach(function (r) {
      if (!r.text) return;
      var row = document.createElement("div");
      row.innerHTML = "<dt>" + esc(r.label) + "</dt><dd>" + rich(r.text) + "</dd>";
      factsEl.insertBefore(row, contactRow);
    });
  }

  var eduEl = $(".edu");
  if (eduEl) {
    var field = function (val, label) { return val ? esc(val) : ph(label); };
    var edu = EDUCATION.filter(function (e) { return DRAFT || e.degree || e.school; });
    eduEl.innerHTML = edu.map(function (e) {
      var where = [field(e.school, "University"), field(e.place, "City, country")].filter(Boolean).join(", ");
      return '<li><p class="years">' + field(e.years, "Years") + "</p>" +
        "<div><h3>" + field(e.degree, "Degree and major") + "</h3>" +
        '<p class="school">' + where + "</p>" +
        (e.note ? '<p class="edu-note">' + esc(e.note) + "</p>" : (DRAFT ? '<p class="edu-note">' + ph("Thesis, focus or key courses (optional)") + "</p>" : "")) +
        "</div></li>";
    }).join("");
    if (!edu.length) document.getElementById("education").hidden = true;
  }

  /* ---------- Setup page ---------- */

  var setupEl = $(".setup");
  if (setupEl) {
    var toc = $(".setup-toc");
    var groups = SETUP.map(function (g) {
      var rows = (g.rows || []).filter(function (r) { return r.tools && r.tools.length; });
      return { title: g.title, note: g.note, rows: rows };
    }).filter(function (g) { return g.rows.length; });

    if (toc) toc.innerHTML = groups.map(function (g) {
      return '<li><a href="#s-' + slug(g.title) + '">' + esc(g.title) + "</a></li>";
    }).join("");

    var tool = function (t) {
      return "<li>" + (t.url ? '<a href="' + esc(t.url) + '">' + esc(t.name) + "</a>" : esc(t.name)) + "</li>";
    };
    setupEl.innerHTML = groups.map(function (g) {
      return '<section class="setup-group" id="s-' + slug(g.title) + '"><div class="setup-head"><h2>' + esc(g.title) + "</h2>" +
        (g.note ? "<p>" + esc(g.note) + "</p>" : "") + '</div><dl class="tools">' +
        g.rows.map(function (r) {
          return '<div class="tool"><dt>' + esc(r.label) + '</dt><dd><ul class="tool-chips">' + r.tools.map(tool).join("") + "</ul>" +
            (r.note ? '<p class="tool-note">' + rich(r.note) + "</p>" : "") + "</dd></div>";
        }).join("") + "</dl></section>";
    }).join("");
  }
  /* ---------- Ideas page ---------- */

  var ideasEl = $(".ideas");
  if (ideasEl) {
    var IDEAS = window.IDEAS || [];
    var ideas = IDEAS.filter(function (i) { return DRAFT || i.title; });
    if (!ideas.length) {
      ideasEl.outerHTML = '<p class="intro">No ideas written up yet.</p>';
    } else {
      ideasEl.innerHTML = ideas.map(function (i) {
        var tags = (i.tags || []).length
          ? '<p class="stack">' + i.tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</p>"
          : (DRAFT ? '<p class="stack">' + ph("tags") + "</p>" : "");
        return '<li class="idea"><div class="idea-meta"><p class="years">' + (i.added ? esc(i.added) : ph("Added")) + "</p>" + tags + "</div>" +
          "<div><h2>" + (i.title ? esc(i.title) : ph("Idea name")) + "</h2>" +
          '<p class="pitch">' + (i.pitch ? rich(i.pitch) : ph("One sentence: what it would do")) + "</p>" +
          (i.why ? '<p class="why">' + rich(i.why) + "</p>" : (DRAFT ? '<p class="why">' + ph("Why: the problem, or why it interests you") + "</p>" : "")) +
          "</div></li>";
      }).join("");
    }
  }

  /* ---------- Interests page ---------- */

  var interestsEl = $(".interests");
  if (interestsEl) {
    var INT = SITE.interests || {};

    $(".players").innerHTML = (INT.players || []).map(function (pl, i) {
      var id = "pl-" + (i + 1);
      var note = pl.note ? esc(pl.note) : ph("Note: one short line");
      // keep tooltips of players near the left edge inside the pitch
      var edge = pl.x < 15 ? " tip-start" : "";
      return '<li class="player' + edge + '" style="--x:' + Number(pl.x) + ";--y:" + Number(pl.y) + '">' +
        '<div class="player-hit" tabindex="0" role="group" aria-labelledby="' + id + '"' + (note ? ' aria-describedby="' + id + '-note"' : "") + ">" +
        '<span class="player-no" aria-hidden="true">' + (i + 1) + "</span>" +
        '<span class="player-name" id="' + id + '">' + esc(pl.name) + "</span>" +
        (note ? '<span class="player-note" id="' + id + '-note" role="tooltip">' + note + "</span>" : "") +
        "</div></li>";
    }).join("");

    var benchNo = (INT.players || []).length;
    $(".bench-groups").innerHTML = (INT.bench || []).map(function (g) {
      var id = "bench-" + slug(g.label);
      var tokens = (g.tokens || []).filter(function (t) { return t.name; }).map(function (t, i) {
        var tid = id + "-" + i;
        return '<li><div class="token" tabindex="0" role="group" aria-labelledby="' + tid + '"><span class="token-dot" aria-hidden="true">' + (++benchNo) + "</span>" +
          '<span class="token-name" id="' + tid + '">' + esc(t.name) + "</span></div></li>";
      }).join("");
      return tokens ? '<div><h4 class="mono-label" id="' + id + '">' + esc(g.label) + '</h4><ul class="tokens" aria-labelledby="' + id + '">' + tokens + "</ul></div>" : "";
    }).join("");

    $(".garage").hidden = !INT.showGarage;

    var onTrack = INT.onTrack || "BenchBrief";
    $(".track-name").textContent = onTrack;

    var garage = INT.garage || [];
    var bays = $(".bays");
    var board = $(".bay-board");
    var bayNo = function (i) { return "bay " + (i < 9 ? "0" : "") + (i + 1); };

    var showBay = function (i) {
      var b = garage[i];
      bays.querySelectorAll("button").forEach(function (el, j) { el.setAttribute("aria-pressed", String(i === j)); });
      board.innerHTML =
        '<div><p class="mono-label">' + bayNo(i) + "</p><h3>" + esc(b.name) + "</h3>" +
        '<p class="bay-after">fits after: ' + esc(onTrack) + " ships</p></div>" +
        '<div><p class="mono-label">improves</p><p>' + rich(b.improves) + "</p></div>" +
        '<div><p class="mono-label">parts needed</p><ul>' +
        (b.parts || []).map(function (x) { return "<li>" + rich(x) + "</li>"; }).join("") + "</ul></div>";
    };

    bays.innerHTML = garage.map(function (b, i) {
      return '<button type="button" class="bay" aria-pressed="false" aria-controls="bay-board">' +
        '<span class="shutter" aria-hidden="true"></span>' +
        '<span class="mono-label">' + bayNo(i) + "</span>" +
        '<svg class="bay-car" viewBox="0 0 44 108" aria-hidden="true" focusable="false"><use href="#car"/></svg>' +
        '<span class="bay-name">' + esc(b.name) + "</span></button>";
    }).join("");
    bays.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (btn) showBay(Array.prototype.indexOf.call(bays.children, btn));
    });
    if (garage.length) showBay(0);
  }

  /* ---------- Journey page ---------- */

  var journeyEl = $(".journey");
  if (journeyEl) {
    var J = window.JOURNEY || {};
    var JSTATUS = {
      shipped: { label: "Shipped", cls: "s-built" },
      in_progress: { label: "In progress", cls: "s-building" },
      planned: { label: "Planned", cls: "s-planned" },
      learning_build: { label: "Learning build", cls: "s-learning" }
    };
    var tkey = function (t) { return slug(t); };
    var evid = function (arr) {
      var items = (arr || []).map(function (l) {
        return "<li>" + (l.url
          ? '<a class="out" href="' + esc(l.url) + '">' + esc(l.label) + ' <span aria-hidden="true">↗</span></a>'
          : "<span>" + esc(l.label) + "</span>") + "</li>";
      }).join("");
      return items ? '<div class="tl-evidence"><span class="tl-k">Evidence</span><ul>' + items + "</ul></div>" : "";
    };
    var line = function (key, label, text) {
      return text ? '<p class="tl-line"><span class="tl-k t-' + key + '">' + label + " ·</span> " + rich(text) + "</p>" : "";
    };
    var entries = (J.entries || []).map(function (e, i) {
      var st = JSTATUS[e.status];
      var hollow = e.hollow || e.status === "planned";
      return '<li class="tl-item' + (hollow ? " is-hollow" : "") + '">' +
        '<div class="tl-date">' + esc(e.date) + "</div>" +
        '<div class="tl-rail" aria-hidden="true"><span class="tl-dot"></span></div>' +
        '<div class="tl-body"><h2>' + esc(e.title) + "</h2>" +
        (st ? '<p class="tl-status"><span class="status ' + st.cls + '"><span class="dot" aria-hidden="true"></span>' + st.label + "</span></p>" : "") +
        (e.summary ? '<p class="tl-summary">' + rich(e.summary) + "</p>" : "") +
        evid(e.evidence) + line("health", "Health", e.health) + line("family", "Family", e.family) +
        (e.insight ? '<p class="tl-insight"><em>What changed: ' + rich(e.insight) + "</em></p>" : "") +
        "</div></li>";
    }).join("");

    var ctaLinks = [
      { label: "email", href: SITE.email ? "mailto:" + SITE.email : "" },
      { label: "linkedin", href: SITE.linkedin },
      { label: "github", href: SITE.github }
    ].filter(function (c) { return c.href; }).map(function (c) {
      return '<a class="out" href="' + esc(c.href) + '">' + c.label + ' <span aria-hidden="true">↗</span></a>';
    }).join("");

    document.title = (SITE.name || "Mani") + " | " + (J.title || "Journey");
    journeyEl.innerHTML =
      '<section class="page-intro journey-head">' +
        '<p class="kicker mono">' + esc(J.eyebrow || "") + "</p>" +
        "<h1>" + esc(J.title || "Journey") + "</h1></section>" +
      '<section class="journey-why" aria-labelledby="why-h"><h2 id="why-h">' + esc(J.introTitle || "") + "</h2><div>" +
        [].concat(J.intro || []).map(function (t) { return "<p>" + rich(t) + "</p>"; }).join("") +
        (J.threads && J.threads.length ? '<ul class="threads" aria-label="Threads">' +
          J.threads.map(function (t) { return '<li class="t-' + tkey(t) + '"><span class="dot" aria-hidden="true"></span>' + esc(t) + "</li>"; }).join("") + "</ul>" : "") +
      "</div></section>" +
      '<section aria-label="Timeline"><ol class="timeline">' + entries + "</ol></section>" +
      '<section class="journey-cta" aria-labelledby="cta-h"><h2 id="cta-h">' + esc((J.cta && J.cta.title) || "") + "</h2>" +
        (ctaLinks ? '<p class="links">' + ctaLinks + "</p>" : "") + "</section>";
  }

  /* ---------- Articles page ---------- */

  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return esc(iso);
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }

  var articlesEl = $(".articles");
  if (articlesEl) {
    var arts = (window.ARTICLES || []).filter(function (a) { return DRAFT || (a.title && a.url && !a.sample); });
    arts.sort(function (a, b) { return (b.read || "").localeCompare(a.read || ""); });
    var afilter = $(".filter");
    if (!arts.length) {
      afilter.hidden = true;
      articlesEl.outerHTML = '<p class="intro">Nothing here yet.</p>';
    } else {
      articlesEl.innerHTML = arts.map(function (a) {
        var title = a.title
          ? (a.url ? '<a href="' + esc(a.url) + '">' + esc(a.title) + ' <span class="arrow" aria-hidden="true">↗</span></a>' : esc(a.title))
          : ph("Article title, linked to the article");
        var tags = (a.tags || []).length
          ? '<p class="stack">' + a.tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</p>"
          : (DRAFT ? '<p class="stack">' + ph("tags") + "</p>" : "");
        return '<li class="article" data-tags="' + esc((a.tags || []).join("|")) + '">' +
          '<div class="article-meta"><p class="years">' + (a.sample ? '<span class="sample">Sample</span>' : (a.read ? fmtDate(a.read) : ph("Date read"))) + "</p>" +
          '<p class="source">' + (a.source ? esc(a.source) : ph("Source")) + "</p></div>" +
          "<div><h2>" + title + "</h2>" +
          '<p class="note">' + (a.note ? rich(a.note) : ph("Your note: why it's worth reading")) + "</p>" + tags + "</div></li>";
      }).join("");

      var tagCounts = {};
      arts.forEach(function (a) { (a.tags || []).forEach(function (t) { tagCounts[t] = (tagCounts[t] || 0) + 1; }); });
      var tagList = Object.keys(tagCounts).sort();
      if (!tagList.length) {
        afilter.hidden = true;
      } else {
        afilter.innerHTML = ['<button type="button" data-f="" aria-pressed="true">All <span class="n">' + arts.length + "</span></button>"].concat(
          tagList.map(function (t) {
            return '<button type="button" data-f="' + esc(t) + '" aria-pressed="false">' + esc(t) + ' <span class="n">' + tagCounts[t] + "</span></button>";
          })).join("");
        afilter.addEventListener("click", function (e) {
          var btn = e.target.closest("button");
          if (!btn) return;
          var f = btn.getAttribute("data-f");
          afilter.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
          articlesEl.querySelectorAll(".article").forEach(function (el) {
            el.hidden = !!f && el.getAttribute("data-tags").split("|").indexOf(f) < 0;
          });
        });
      }
    }
  }

  /* ---------- Photos page ---------- */

  var photosEl = $(".photos");
  if (photosEl) {
    var photos = (window.PHOTOS || []).filter(function (p) { return DRAFT || (p.src && !p.sample); });
    if (!photos.length) {
      photosEl.outerHTML = '<p class="intro">No photos yet.</p>';
    } else {
      photosEl.innerHTML = photos.map(function (p, i) {
        var cap = [p.caption, p.place, p.date].filter(Boolean).map(esc).join(", ");
        if (!p.src) {
          return '<li class="photo photo-ph" style="aspect-ratio:' + (i % 3 === 1 ? "3/4" : "4/3") + '">' +
            ph("photos/your-photo.jpg") + '<span class="ph-note">Add src, alt, caption, place and date in data.js</span></li>';
        }
        return '<li class="photo"><button type="button" data-i="' + i + '">' +
          '<img src="' + esc(p.src) + '" alt="' + esc(p.alt || p.caption || "") + '" loading="lazy"></button>' +
          (cap ? "<p>" + cap + "</p>" : "") + "</li>";
      }).join("");

      var lb = $(".lightbox");
      var lbImg = lb.querySelector("img");
      var lbCap = lb.querySelector(".lb-cap");
      photosEl.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-i]");
        if (!btn) return;
        var p = photos[+btn.getAttribute("data-i")];
        lbImg.src = p.src;
        lbImg.alt = p.alt || p.caption || "";
        lbCap.textContent = [p.caption, p.place, p.date].filter(Boolean).join(", ");
        lb.showModal();
      });
      lb.querySelector(".lb-close").addEventListener("click", function () { lb.close(); });
      lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
    }
  }
})();
