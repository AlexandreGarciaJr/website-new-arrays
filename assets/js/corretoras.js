/* =========================================================
   New Arrays | Página /corretoras (consórcio e seguros)
   1. Topo: fundo sólido na rolagem, menu do celular
   2. Entrada do hero (palavras do título) e "surgir" das seções
   3. O PROBLEMA: gráfico em canvas guiado pela rolagem
      oscilando (bom/ruim) → próximo mês incerto → linha previsível
   4. A CAUSA: funil em canvas, sem processo x com processo
   5. A SOLUÇÃO: trilho Atrair → Conduzir → Fechar acende com a rolagem
   6. Vídeo com som no clique
   7. Formulário fixo (sem pop-up) → api/lead.php (mesma planilha do site)
   8. Eventos de medição: "na:evento" (lido pelo rastreio.js → GA4, Pixel)
   Movimento reduzido: tudo aparece pronto, o gráfico só muda de estado.
   ========================================================= */
(function () {
  "use strict";
  var doc = document, w = window;
  var reduzido = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CFG = w.NA_CONFIG || {};
  var WA = CFG.whatsapp || "5511995572722";
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var suave = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  doc.documentElement.classList.add("js");

  function track(evento, dados) {
    var d = Object.assign({ event: evento, page_type: "lp_corretoras" }, dados || {});
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push(d);
    doc.dispatchEvent(new CustomEvent("na:evento", { detail: d }));
  }

  /* ---------- 1. Topo ---------- */
  var topo = $(".topo"), menuBt = $(".topo__menu"), nav = $("#menu");
  function topoSolido() { if (topo) topo.classList.toggle("topo--solido", w.scrollY > 12); }
  w.addEventListener("scroll", topoSolido, { passive: true }); topoSolido();
  if (menuBt && nav) {
    menuBt.addEventListener("click", function () {
      var aberto = !nav.classList.contains("aberto");
      nav.classList.toggle("aberto", aberto);
      menuBt.setAttribute("aria-expanded", String(aberto));
      menuBt.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
    });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("aberto"); menuBt.setAttribute("aria-expanded", "false"); }); });
  }

  /* ---------- 2. Entrada do hero e surgir ---------- */
  var titulo = $("[data-palavras]");
  if (titulo && !reduzido) {
    var i = 0;
    (function quebrar(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(" ")); return; }
            var s = doc.createElement("span"); s.className = "pal"; s.style.setProperty("--i", i++); s.textContent = p; frag.appendChild(s);
          });
          no.replaceChild(frag, c);
        } else if (c.nodeType === 1) quebrar(c);
      });
    })(titulo);
    var base = 0.15 + i * 0.06 + 0.2;
    $$(".co-entra").forEach(function (el, k) { el.style.setProperty("--d", (base + k * 0.09).toFixed(2) + "s"); });
  }
  var surgir = $$("[data-co]");
  if ("IntersectionObserver" in w && !reduzido) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("co-visivel"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    surgir.forEach(function (el) { io.observe(el); });
  } else surgir.forEach(function (el) { el.classList.add("co-visivel"); });

  /* utilitário: canvas nítido (DPR limitado) */
  function preparar(canvas) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(w.devicePixelRatio || 1, 2);
    function medir() {
      var r = canvas.getBoundingClientRect();
      if (!r.width) return;
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      canvas._w = r.width; canvas._h = r.height;
    }
    medir();
    return { ctx: ctx, medir: medir };
  }
  function naTela(el, cb) {
    if (!("IntersectionObserver" in w)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { rootMargin: "120px 0px" }).observe(el);
  }

  var TEAL = "#40ADBD", TEAL_FORTE = "#1098AD", RUIM = "#F2738A", LINHA = "rgba(255,255,255,0.08)", TXT = "#959595";

  /* ---------- 3. Gráfico do problema ---------- */
  (function grafico() {
    var canvas = $(".co-grafico__canvas"), passos = $$(".co-passo"), estado = $("[data-grafico-estado]"), rotulo = $("[data-grafico-rotulo]");
    if (!canvas || !passos.length) return;
    var p = preparar(canvas), ctx = p.ctx;
    var OSC = [0.62, 0.26, 0.72, 0.3, 0.66, 0.22, 0.7, 0.34, 0.6, 0.28];   // um mês bom, outro ruim
    var PREV = [0.2, 0.26, 0.31, 0.38, 0.44, 0.5, 0.57, 0.64, 0.72, 0.82]; // com processo
    var HOJE = 6;
    var alvo = 0, atual = 0, visivel = false, raf = 0, t0 = performance.now();
    var ESTADOS = [["Oscilando", false, "Vendas · mês a mês"], ["Próximo mês: ?", false, "Projeção de vendas"], ["Previsível", true, "Vendas · com processo"]];
    var ultimoPasso = -1;

    function progresso() {
      // 0 a 2: quanto dos passos já cruzou o meio da tela
      var meio = w.innerHeight * (w.innerWidth < 900 ? 0.8 : 0.55), s = 0; // no celular o gráfico ocupa o alto da tela
      passos.forEach(function (el, k) {
        if (k === 0) return;
        var r = el.getBoundingClientRect();
        s += clamp((meio - r.top) / (r.height * 0.6), 0, 1);
      });
      return s;
    }
    function passoAtivo(s) { return s < 0.5 ? 0 : s < 1.5 ? 1 : 2; }

    function desenhar(s, tempo) {
      var W = canvas._w, H = canvas._h; if (!W) return;
      ctx.clearRect(0, 0, W, H);
      var esq = 14, dir = W - 14, topoY = 26, base = H - 30;
      // grade
      ctx.strokeStyle = LINHA; ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) { var gy = topoY + (base - topoY) * g / 4; ctx.beginPath(); ctx.moveTo(esq, gy); ctx.lineTo(dir, gy); ctx.stroke(); }
      var n = OSC.length, passo = (dir - esq) / n;
      var x = function (k) { return esq + passo * (k + 0.5); };
      var y = function (v) { return base - (base - topoY) * v; };
      var kBarras = 1 - suave(0.3, 0.8, s), kLeque = suave(0.3, 0.8, s) * (1 - suave(1.3, 1.8, s)), kPrev = suave(1.3, 1.8, s);

      // barras: bom (azul) e ruim (rosa)
      if (kBarras > 0.01) {
        ctx.globalAlpha = kBarras;
        for (var k = 0; k < n; k++) {
          var bom = OSC[k] > 0.45, h = (base - y(OSC[k])) * (reduzido ? 1 : clamp((tempo - t0) / 900 - k * 0.06, 0, 1));
          ctx.fillStyle = bom ? TEAL : RUIM;
          var bw = passo * 0.56; roundRect(x(k) - bw / 2, base - h, bw, h, 6); ctx.fill();
          if (k < 4 && h > 10) { ctx.fillStyle = bom ? TEAL : RUIM; ctx.font = "700 11px Inter, Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillText(bom ? "BOM" : "RUIM", x(k), base - h - 8); }
        }
        ctx.globalAlpha = 1;
      }
      // linha (oscilando → previsível)
      var kLinha = Math.max(kLeque, kPrev);
      if (kLinha > 0.01) {
        var pts = [];
        var ate = kPrev > 0.01 ? n - 1 : HOJE;
        for (var j = 0; j <= ate; j++) pts.push([x(j), y(OSC[j] * (1 - kPrev) + PREV[j] * kPrev)]);
        if (kPrev > 0.01) { // área preenchida
          var gr = ctx.createLinearGradient(0, topoY, 0, base); gr.addColorStop(0, "rgba(16,152,173," + (0.35 * kPrev) + ")"); gr.addColorStop(1, "rgba(16,152,173,0)");
          ctx.beginPath(); ctx.moveTo(pts[0][0], base); pts.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); ctx.lineTo(pts[pts.length - 1][0], base); ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
        }
        ctx.globalAlpha = kLinha; ctx.strokeStyle = kPrev > 0.5 ? TEAL : "#E6E6E6"; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.lineCap = "round";
        ctx.beginPath(); pts.forEach(function (q, m) { if (m) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
        // pontos
        pts.forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], 3.5, 0, Math.PI * 2); ctx.fillStyle = kPrev > 0.5 ? TEAL : "#E6E6E6"; ctx.fill(); });
        ctx.globalAlpha = 1;
      }
      // leque de projeções incertas a partir de "hoje"
      if (kLeque > 0.01) {
        var hx = x(HOJE), hy = y(OSC[HOJE]);
        ctx.globalAlpha = kLeque;
        ctx.setLineDash([3, 6]); ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(hx, topoY - 6); ctx.lineTo(hx, base); ctx.stroke();
        var balanco = reduzido ? 0 : Math.sin(tempo / 700) * 0.03;
        [0.95, 0.8, 0.62, 0.45, 0.28, 0.12, 0.04].forEach(function (v, m) {
          var ex = dir - 6, ey = y(clamp(v + (m % 2 ? balanco : -balanco), 0, 1));
          ctx.strokeStyle = "rgba(242,115,138,0.75)"; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.setLineDash([]); ctx.fillStyle = RUIM; ctx.font = "800 15px Inter, Arial, sans-serif"; ctx.textAlign = "right"; ctx.fillText("?", ex - 2, ey - 6); ctx.setLineDash([3, 6]);
        });
        ctx.setLineDash([]);
        var pulso = reduzido ? 0 : (tempo / 1200) % 1;
        ctx.beginPath(); ctx.arc(hx, hy, 6 + pulso * 14, 0, Math.PI * 2); ctx.strokeStyle = "rgba(242,115,138," + (1 - pulso) * 0.8 + ")"; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fillStyle = RUIM; ctx.fill();
        ctx.fillStyle = TXT; ctx.font = "700 11px Inter, Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillText("HOJE", hx, H - 10);
        ctx.globalAlpha = 1;
      }
      // selo "previsível" na ponta
      if (kPrev > 0.6) {
        var px = x(n - 1), py = y(PREV[n - 1]);
        ctx.globalAlpha = (kPrev - 0.6) / 0.4;
        var pul = reduzido ? 0 : (tempo / 1400) % 1;
        ctx.beginPath(); ctx.arc(px, py, 7 + pul * 16, 0, Math.PI * 2); ctx.strokeStyle = "rgba(64,173,189," + (1 - pul) * 0.8 + ")"; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fillStyle = TEAL; ctx.fill();
        ctx.globalAlpha = 1;
      }
      // eixo: meses
      if (kBarras > 0.5 || kPrev > 0.5) {
        ctx.fillStyle = TXT; ctx.font = "600 10px Inter, Arial, sans-serif"; ctx.textAlign = "center";
        ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT"].forEach(function (m, k) { if (k % 2 === 0) ctx.fillText(m, x(k), H - 10); });
      }
    }
    function roundRect(x, y, w2, h, r) { r = Math.min(r, h / 2, w2 / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w2, y, x + w2, y + h, r); ctx.arcTo(x + w2, y + h, x, y + h, r); ctx.lineTo(x, y + h); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath(); }

    function quadro(tempo) {
      raf = 0;
      alvo = progresso();
      atual += (alvo - atual) * (reduzido ? 1 : 0.12);
      if (Math.abs(alvo - atual) < 0.001) atual = alvo;
      var ativo = passoAtivo(alvo);
      if (ativo !== ultimoPasso) {
        ultimoPasso = ativo;
        passos.forEach(function (el, k) { el.classList.toggle("ativo", k === ativo); });
        if (estado) { estado.textContent = ESTADOS[ativo][0]; estado.classList.toggle("bom", ESTADOS[ativo][1]); }
        if (rotulo) rotulo.textContent = ESTADOS[ativo][2];
      }
      desenhar(reduzido ? Math.round(atual) : atual, tempo);
      if (visivel && (!reduzido || Math.abs(alvo - atual) > 0.001)) raf = requestAnimationFrame(quadro);
    }
    function pedir() { if (!raf) raf = requestAnimationFrame(quadro); }
    naTela(canvas, function (v) { visivel = v; if (v) pedir(); });
    w.addEventListener("scroll", pedir, { passive: true });
    w.addEventListener("resize", function () { p.medir(); pedir(); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(pedir);
    pedir();
  })();

  /* ---------- 4. Funil: sem processo x com processo ---------- */
  (function funil() {
    var canvas = $(".co-funil__canvas"), bts = $$("[data-funil]");
    if (!canvas) return;
    var p = preparar(canvas), ctx = p.ctx;
    var modo = "sem", tocou = false, visivel = false, raf = 0, ultimo = 0, gerar = 0;
    var parts = [], cont = { leads: 0, vendas: 0 };
    function escolher(m, manual) {
      modo = m; if (manual) tocou = true;
      bts.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-funil") === m)); });
      cont = { leads: 0, vendas: 0 }; parts = [];
      if (reduzido) estatico();
      if (manual) track("funil_comparar", { modo: m });
    }
    bts.forEach(function (b) { b.addEventListener("click", function () { escolher(b.getAttribute("data-funil"), true); }); });
    // troca sozinho de tempos em tempos, até a pessoa clicar
    setInterval(function () { if (!tocou && visivel && !reduzido) escolher(modo === "sem" ? "com" : "sem", false); }, 6500);

    function geo() {
      var W = canvas._w, H = canvas._h;
      return { W: W, H: H, cx: W / 2, topo: 34, boca: W * 0.42, pescoco: W * 0.09, meio: H * 0.5, fundo: H * 0.74, baseY: H - 26 };
    }
    function larguraEm(g, yy) { // meia-largura do funil na altura yy
      if (yy <= g.topo) return g.boca;
      if (yy >= g.fundo) return g.pescoco;
      return g.boca + (g.pescoco - g.boca) * ((yy - g.topo) / (g.fundo - g.topo));
    }
    function nova(g) {
      return { x: g.cx + (Math.random() * 2 - 1) * g.boca * 0.85, y: g.topo - 10, vx: 0, vy: 40 + Math.random() * 30, escapa: modo === "sem" && Math.random() < 0.72, saiu: false, vida: 1, r: 3 + Math.random() * 1.6 };
    }
    function desenharFunil(g) {
      ctx.clearRect(0, 0, g.W, g.H);
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(g.cx - g.boca, g.topo); ctx.lineTo(g.cx - g.pescoco, g.fundo); ctx.lineTo(g.cx - g.pescoco, g.fundo + 26);
      ctx.moveTo(g.cx + g.boca, g.topo); ctx.lineTo(g.cx + g.pescoco, g.fundo); ctx.lineTo(g.cx + g.pescoco, g.fundo + 26);
      ctx.stroke();
      // faixa do processo
      var my = g.meio, mw = larguraEm(g, my);
      ctx.setLineDash(modo === "sem" ? [6, 6] : []);
      ctx.strokeStyle = modo === "sem" ? RUIM : TEAL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(g.cx - mw, my); ctx.lineTo(g.cx + mw, my); ctx.stroke(); ctx.setLineDash([]);
      var rot = modo === "sem" ? "SEM PROCESSO" : "COM PROCESSO";
      ctx.font = "800 11px Inter, Arial, sans-serif"; var tw = ctx.measureText(rot).width + 20;
      ctx.fillStyle = modo === "sem" ? RUIM : TEAL_FORTE; pill(g.cx - tw / 2, my - 12, tw, 24); ctx.fill();
      ctx.fillStyle = "#0A0A0A"; ctx.textAlign = "center"; ctx.fillText(rot, g.cx, my + 4);
      // placar
      var taxa = cont.leads ? Math.round(cont.vendas / cont.leads * 100) : 0;
      ctx.fillStyle = "#B7B7B7"; ctx.font = "600 12px Inter, Arial, sans-serif"; ctx.textAlign = "left";
      ctx.fillText("Leads: " + cont.leads, 6, 16);
      ctx.textAlign = "right"; ctx.fillStyle = modo === "sem" ? RUIM : TEAL;
      ctx.fillText(cont.leads >= 8 ? "Chegam à venda: " + taxa + "%" : "Chegam à venda: …", g.W - 6, 16);
    }
    function pill(x, y, w2, h) { var r = h / 2; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w2, y, x + w2, y + h, r); ctx.arcTo(x + w2, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w2, y, r); ctx.closePath(); }
    function estatico() {
      var g = geo(); if (!g.W) return;
      cont = modo === "sem" ? { leads: 20, vendas: 5 } : { leads: 20, vendas: 17 };
      desenharFunil(g);
      for (var k = 0; k < 14; k++) {
        var yy = g.topo + (g.fundo - g.topo) * (k / 14), hw = larguraEm(g, yy) * 0.7;
        var fora = modo === "sem" && yy > g.meio && k % 3 !== 0;
        ctx.beginPath(); ctx.arc(fora ? g.cx + (k % 2 ? 1 : -1) * (hw + 40) : g.cx + Math.sin(k * 2.3) * hw, yy, 4, 0, Math.PI * 2);
        ctx.fillStyle = fora ? RUIM : (yy > g.meio ? TEAL : "#E6E6E6"); ctx.fill();
      }
    }
    function quadro(t) {
      raf = 0;
      var g = geo(); if (!g.W) return;
      var dt = Math.min(0.05, ultimo ? (t - ultimo) / 1000 : 0.016); ultimo = t;
      gerar += dt; if (gerar > 0.2) { gerar = 0; parts.push(nova(g)); cont.leads++; }
      desenharFunil(g);
      parts.forEach(function (q) {
        if (q.saiu) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 220 * dt; q.vida -= dt * 1.4; }
        else {
          q.y += q.vy * dt; q.vy = Math.min(q.vy + 60 * dt, 140);
          var hw = larguraEm(g, q.y) - q.r - 2;
          q.x += (g.cx - q.x) * 0.9 * dt; q.x = clamp(q.x, g.cx - hw, g.cx + hw);
          if (q.escapa && q.y > g.meio) { q.saiu = true; q.vx = (q.x < g.cx ? -1 : 1) * (90 + Math.random() * 90); q.vy = -60; }
          if (!q.escapa && !q.contou && q.y > g.fundo + 26) { q.contou = true; cont.vendas++; }
          if (q.y > g.baseY + 6) q.vida = 0;
        }
        var cor = q.saiu ? RUIM : (q.y > g.meio ? TEAL : "#E6E6E6");
        ctx.globalAlpha = clamp(q.vida, 0, 1);
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fillStyle = cor; ctx.fill();
      });
      ctx.globalAlpha = 1;
      parts = parts.filter(function (q) { return q.vida > 0; });
      if (visivel) raf = requestAnimationFrame(quadro);
    }
    naTela(canvas, function (v) { visivel = v; if (reduzido) { estatico(); return; } if (v && !raf) { ultimo = 0; raf = requestAnimationFrame(quadro); } });
    w.addEventListener("resize", function () { p.medir(); if (reduzido) estatico(); });
    if (reduzido) estatico();
  })();

  /* ---------- 5. Trilho Atrair → Conduzir → Fechar ---------- */
  (function etapas() {
    var lista = $("[data-etapas]"); if (!lista) return;
    var itens = $$(".co-etapa", lista), raf = 0;
    function atualizar() {
      raf = 0;
      var r = lista.getBoundingClientRect(), vh = w.innerHeight;
      var p = reduzido ? 1 : clamp((vh * 0.8 - r.top) / (r.height + vh * 0.15), 0, 1);
      lista.style.setProperty("--prog", p.toFixed(3));
      itens.forEach(function (el, k) { el.classList.toggle("aceso", p >= (itens.length > 1 ? k / (itens.length - 1) : 0) * 0.92 + 0.02); });
    }
    w.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(atualizar); }, { passive: true });
    atualizar();
  })();

  /* ---------- 6. Vídeo ---------- */
  (function video() {
    var caixa = $(".co-celular"); if (!caixa) return;
    var v = $("video", caixa), bt = $("[data-play]", caixa), contou = false;
    function tocar() {
      v.muted = false; v.controls = true;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      if (!contou) { contou = true; track("video_play", { video_name: "corretoras_1min" }); }
    }
    bt.addEventListener("click", tocar);
    v.addEventListener("play", function () { caixa.classList.add("tocando"); });
    v.addEventListener("pause", function () { if (!v.seeking) caixa.classList.remove("tocando"); });
    v.addEventListener("ended", function () { caixa.classList.remove("tocando"); track("video_complete", { video_name: "corretoras_1min" }); });
  })();

  /* ---------- 7. Formulário ---------- */
  var origem = (function () {
    var chaves = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"], salvo = null;
    try { salvo = JSON.parse(sessionStorage.getItem("na_origem") || "null"); } catch (e) {}
    var params = new URLSearchParams(location.search);
    if (!salvo || chaves.some(function (c) { return params.get(c); })) {
      salvo = { landing_page: location.pathname + location.search, referrer: doc.referrer || "" };
      chaves.forEach(function (c) { if (params.get(c)) salvo[c] = params.get(c).slice(0, 200); });
      try { sessionStorage.setItem("na_origem", JSON.stringify(salvo)); } catch (e) {}
    }
    return salvo;
  })();

  (function formulario() {
    var form = $("#co-form"); if (!form) return;
    var VAL = w.NA_validar;
    var ROT = {
      segmento: { consorcio: "Consórcio", seguros: "Seguros", os_dois: "Consórcio e seguros" },
      time: { so_eu: "Só eu", "2_5": "2 a 5 pessoas", "6_15": "6 a 15 pessoas", "16_mais": "16 ou mais pessoas" }
    };
    var campos = $("[data-campos]", form), ok = $("[data-ok]", form), aviso = $("[data-aviso]", form), bt = $(".co-form__enviar", form);
    var comecou = false, enviando = false, id = null;
    var sugestao = $("#c-email-sugestao"), sugBt = sugestao && $("button", sugestao);

    function uuid() { return (w.crypto && crypto.randomUUID) ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2); }
    function radio(nome) { var r = form.querySelector('input[name="' + nome + '"]:checked'); return r ? r.value : ""; }
    function valores() {
      return {
        nome: form.nome.value.trim().replace(/\s+/g, " "), telefone: form.telefone.value.trim(), email: form.email.value.trim().toLowerCase(),
        corretora: form.corretora.value.trim().replace(/\s+/g, " "), segmento: radio("segmento"), time: radio("time"),
        consentimento: form.consentimento.checked, isca: form.site.value
      };
    }
    function erro(campo, msg) {
      var el = $("#c-" + campo + "-erro"); if (el) el.textContent = msg || "";
      var alvo = campo === "segmento" || campo === "time" ? form.querySelector('input[name="' + campo + '"]').closest("fieldset")
        : campo === "consent" ? form.consentimento : form.querySelector("#c-" + (campo === "tel" ? "tel" : campo));
      if (alvo) { if (msg) alvo.setAttribute("aria-invalid", "true"); else alvo.removeAttribute("aria-invalid"); }
      return !msg;
    }
    var regras = {
      nome: function (v) { return VAL ? VAL.nome(v.nome).msg : (v.nome.split(" ").length < 2 ? "Informe nome e sobrenome." : ""); },
      tel: function (v) { return VAL ? VAL.telefone(v.telefone).msg : (v.telefone.replace(/\D/g, "").length < 10 ? "Inclua o DDD e o número completo." : ""); },
      email: function (v) {
        if (!VAL) return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v.email) ? "" : "Confira o e-mail.";
        var r = VAL.email(v.email);
        if (sugestao) { sugestao.hidden = !r.sugestao; if (r.sugestao) sugBt.textContent = r.sugestao; }
        return r.msg || "";
      },
      corretora: function (v) { return v.corretora.length < 2 ? "Informe o nome da corretora." : ""; },
      segmento: function (v) { return v.segmento ? "" : "Escolha o que você vende."; },
      time: function (v) { return v.time ? "" : "Escolha o tamanho do time."; },
      consent: function (v) { return v.consentimento ? "" : "Precisamos da sua autorização para entrar em contato."; }
    };
    function validar(soEste) {
      var v = valores(), tudoOk = true, primeiro = null;
      Object.keys(regras).forEach(function (c) {
        if (soEste && soEste !== c) return;
        var m = regras[c](v); if (!erro(c, m)) { tudoOk = false; if (!primeiro) primeiro = c; }
      });
      return { ok: tudoOk, primeiro: primeiro, v: v };
    }
    // valida ao sair do campo (sem incomodar enquanto digita)
    [["nome", "nome"], ["tel", "telefone"], ["email", "email"], ["corretora", "corretora"]].forEach(function (par) {
      var input = form[par[1]];
      input.addEventListener("blur", function () { if (input.value.trim()) validar(par[0]); });
      input.addEventListener("input", function () { if (input.getAttribute("aria-invalid")) validar(par[0]); });
    });
    $$('input[type="radio"]', form).forEach(function (r) { r.addEventListener("change", function () { validar(r.name); }); });
    form.consentimento.addEventListener("change", function () { validar("consent"); });
    if (sugBt) sugBt.addEventListener("click", function () { form.email.value = sugBt.textContent; sugestao.hidden = true; validar("email"); form.email.focus(); });
    // máscara leve do telefone brasileiro
    form.telefone.addEventListener("input", function () {
      var v = form.telefone.value; if (v.charAt(0) === "+") return;
      var d = v.replace(/\D/g, "").slice(0, 11);
      var f = d.length > 10 ? "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7) : d.length > 6 ? "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6) : d.length > 2 ? "(" + d.slice(0, 2) + ") " + d.slice(2) : d;
      if (f !== v) form.telefone.value = f;
    });
    form.addEventListener("focusin", function () { if (!comecou) { comecou = true; track("form_start", { form_name: "corretoras" }); } });

    function linkWhatsApp(v) {
      var linhas = ["Olá, vim pela página de corretoras da New Arrays e quero vender com previsibilidade."];
      if (v.nome) linhas.push("Nome: " + v.nome);
      if (v.corretora) linhas.push("Corretora: " + v.corretora);
      if (v.segmento) linhas.push("Vendo: " + ROT.segmento[v.segmento]);
      if (v.time) linhas.push("Time de vendas: " + ROT.time[v.time]);
      return "https://wa.me/" + WA + "?text=" + encodeURIComponent(linhas.join("\n"));
    }
    function mostrarAviso(msg, v) {
      aviso.innerHTML = "";
      aviso.appendChild(doc.createTextNode(msg + " "));
      var a = doc.createElement("a"); a.href = linkWhatsApp(v); a.target = "_blank"; a.rel = "noopener"; a.setAttribute("data-wa-pos", "form_falha");
      a.textContent = "Enviar pelo WhatsApp"; aviso.appendChild(a);
      aviso.hidden = false;
    }
    function sucesso(v) {
      campos.hidden = true; ok.hidden = false;
      var pn = $("[data-primeiro-nome]", ok); if (pn) pn.textContent = v.nome.split(" ")[0];
      var a = $("a", ok); if (a) a.href = linkWhatsApp(v);
      $(".co-form__topo", form).hidden = true;
      ok.focus({ preventScroll: true });
      var r = form.getBoundingClientRect(); if (r.top < 0) { if (w.NA_rolar) w.NA_rolar(w.scrollY + r.top - 100, true); else w.scrollTo({ top: w.scrollY + r.top - 100, behavior: "smooth" }); }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (enviando) return;
      aviso.hidden = true;
      var res = validar();
      if (!res.ok) {
        var alvo = res.primeiro === "segmento" || res.primeiro === "time" ? form.querySelector('input[name="' + res.primeiro + '"]') : res.primeiro === "consent" ? form.consentimento : form.querySelector("#c-" + res.primeiro);
        if (alvo) alvo.focus();
        track("form_error", { form_name: "corretoras", campo: res.primeiro });
        return;
      }
      var v = res.v;
      if (v.isca) { sucesso(v); return; } // robô: finge que deu certo e não envia
      id = id || uuid();
      var tel = VAL ? VAL.telefone(v.telefone) : {};
      var payload = {
        form_name: "corretoras", formulario: "corretoras", submission_id: id, submitted_at: new Date().toISOString(),
        corretora: { nome: v.corretora, segmento: { valor: v.segmento, rotulo: ROT.segmento[v.segmento] }, time: { valor: v.time, rotulo: ROT.time[v.time] } },
        contato: { nome: v.nome, telefone: v.telefone, telefone_e164: tel.e164 || "", email: v.email },
        consentimento: { aceito: true, texto: "Autorizo a New Arrays a falar comigo sobre esta solicitação.", politica: location.origin + "/politica-de-privacidade/" },
        origem: {
          page_path: location.pathname, page_url: location.origin + location.pathname,
          landing_page: origem.landing_page || "", referrer: origem.referrer || "",
          utm_source: origem.utm_source || "", utm_medium: origem.utm_medium || "", utm_campaign: origem.utm_campaign || "",
          utm_term: origem.utm_term || "", utm_content: origem.utm_content || "", gclid: origem.gclid || "", fbclid: origem.fbclid || ""
        }
      };
      enviando = true; bt.disabled = true; bt.setAttribute("aria-busy", "true");
      var ctrl = w.AbortController ? new AbortController() : null;
      var limite = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
      fetch(CFG.leadEndpoint || "../api/lead.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); })
        .then(function (res2) {
          if (res2.status === 200 && res2.j && res2.j.ok === true) {
            track("generate_lead", { form_name: "corretoras", service: ROT.segmento[v.segmento], team_size: v.time, lead_source: origem.utm_source || "direto" });
            sucesso(v);
            return;
          }
          if (res2.status === 422 && res2.j && res2.j.erros) {
            var mapa = { nome: "nome", telefone: "tel", email: "email", corretora: "corretora", segmento: "segmento", time: "time", consentimento: "consent" };
            Object.keys(res2.j.erros).forEach(function (k) { if (mapa[k]) erro(mapa[k], res2.j.erros[k]); });
            if (res2.j.erros.geral) mostrarAviso(res2.j.erros.geral, v);
            return;
          }
          var msg = res2.status === 429 ? "Muitas tentativas seguidas. Espere alguns minutos ou envie pelo WhatsApp."
            : res2.status === 500 ? "O envio online ainda está sendo configurado. Envie pelo WhatsApp com um toque, já com seus dados:"
            : "Nosso sistema teve uma instabilidade. Tente de novo ou envie pelo WhatsApp:";
          mostrarAviso(msg, v);
          track("form_error", { form_name: "corretoras", campo: "servidor_" + res2.status });
        })
        .catch(function () {
          mostrarAviso(navigator.onLine === false ? "Parece que você está sem internet. Verifique a conexão e tente de novo, ou envie pelo WhatsApp:" : "Não conseguimos conectar ao servidor. Tente de novo ou envie pelo WhatsApp:", v);
          track("form_error", { form_name: "corretoras", campo: "rede" });
        })
        .then(function () { clearTimeout(limite); enviando = false; bt.disabled = false; bt.removeAttribute("aria-busy"); });
    });
  })();

  /* ---------- no celular, os botões flutuantes saem da frente do formulário ---------- */
  (function () {
    var dock = $(".dock"), alvo = $("#formulario");
    if (!dock || !alvo || !("IntersectionObserver" in w)) return;
    new IntersectionObserver(function (es) { dock.classList.toggle("co-dock-fora", es[0].isIntersecting); }, { rootMargin: "-10% 0px -10% 0px" }).observe(alvo);
  })();

  /* ---------- 8. Cliques de contato e CTAs ---------- */
  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a, button");
    if (!a) return;
    if (a.hasAttribute("data-wa-pos")) track("contact_whatsapp", { cta_position: a.getAttribute("data-wa-pos"), destination: "whatsapp" });
    else if (a.hasAttribute("data-ig-pos")) track("click_instagram", { cta_position: a.getAttribute("data-ig-pos") });
    else if (a.hasAttribute("data-cta-pos") && a.tagName === "A") track("cta_click", { cta_position: a.getAttribute("data-cta-pos"), destination: "formulario" });
  });
})();
