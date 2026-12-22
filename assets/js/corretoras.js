/* =========================================================
   New Arrays | Página /corretoras (consórcio e seguros)

   MOMENTOS DE MOVIMENTO (GSAP + ScrollTrigger + Lenis)
   1. Abertura: as letras do hero se desfazem com a fumaça (WebGL, tinta.js)
      e os colchetes com as informações viajam até emoldurar o celular do
      vídeo (que toca sem som enquanto está na tela). Depois os colchetes
      viram a moldura do gráfico do problema. Tela presa até a linha ficar previsível.
   2. Da causa à solução: tela presa. Os cartões caem no funil, o funil
      passa a qualificar, o lead chega na porta do time de vendas e tudo vira
      a linha Atrair → Qualificar → Entregar. Depois a rolagem é liberada.
   3. Como começamos (seção branca, Three.js): partículas soltas se
      organizam numa escada de quatro degraus.
   4. Formulário em pop-up: abre a partir dos colchetes (a moldura cresce
      até virar a caixa do formulário).

   SEM GSAP OU COM MOVIMENTO REDUZIDO: as cenas viram seções normais,
   empilhadas, e tudo continua legível e clicável.
   ========================================================= */
(function () {
  "use strict";
  var doc = document, w = window, html = doc.documentElement;
  var reduzido = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CFG = w.NA_CONFIG || {};
  var WA = CFG.whatsapp || "5511995572722";
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var suave = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var gsap = w.gsap, ST = w.ScrollTrigger;
  var comGsap = !!(gsap && ST) && !reduzido;
  html.classList.add("js");
  if (comGsap) { gsap.registerPlugin(ST); html.classList.add("co-gsap"); }

  function track(evento, dados) {
    var d = Object.assign({ event: evento, page_type: "lp_corretoras" }, dados || {});
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push(d);
    doc.dispatchEvent(new CustomEvent("na:evento", { detail: d }));
  }

  /* ---------- topo ---------- */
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

  /* ---------- letras: quebra um título em <span class="letra"> (mantém os destaques) ---------- */
  function partir(el) {
    if (!el || el._letras) return el ? el._letras : [];
    var letras = [], i = 0;
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    (function quebrar(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = doc.createDocumentFragment(), txt = c.textContent;
          // U+2060 (word joiner): impede a linha de quebrar entre "bom" e o "." que vem logo depois
          // pontuação colada num destaque ("bom</em>."): as letras entram na última palavra do destaque,
          // com a cor do texto de fora, para a linha nunca quebrar antes do ponto
          var anterior = c.previousSibling, grudar = null;
          if (/^\S/.test(txt) && anterior && anterior.nodeType === 1) {
            var pals = anterior.querySelectorAll(".palavra"); grudar = pals[pals.length - 1] || null;
          }
          txt.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(" ")); return; }
            var pal = doc.createElement("span"); pal.className = "palavra"; pal.setAttribute("aria-hidden", "true");
            if (grudar) { pal = grudar; pal._cor = getComputedStyle(no).color; }
            Array.prototype.forEach.call(p, function (ch) {
              var s = doc.createElement("span"); s.className = "letra"; s.style.setProperty("--i", i++); s.textContent = ch;
              if (pal === grudar) s.style.color = pal._cor;
              pal.appendChild(s); letras.push(s);
            });
            if (pal === grudar) grudar = null; else frag.appendChild(pal);
          });
          no.replaceChild(frag, c);
        } else if (c.nodeType === 1) quebrar(c);
      });
    })(el);
    el._letras = letras;
    return letras;
  }

  /* ---------- entrada do hero ---------- */
  var tituloHero = $("#co-titulo");
  var letrasHero = reduzido ? [] : partir(tituloHero), entradaHero = null;
  if (comGsap) {
    // A entrada anima as PALAVRAS; a rolagem anima as LETRAS (e o que está dentro dos invólucros).
    // Elementos diferentes = uma animação nunca "congela" a outra pela metade
    // (era o bug da letra sumindo e do título que não voltava depois de recarregar lá embaixo).
    entradaHero = gsap.from($$(".palavra", tituloHero), { yPercent: 60, rotation: 4, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.06, delay: 0.1 });
    gsap.from($$(".co-entra"), { y: 18, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.09, delay: 0.5 });
  } else if (!reduzido) {
    var base = 0.1 + letrasHero.length * 0.018 + 0.2;
    $$(".co-entra").forEach(function (el, k) { el.style.setProperty("--d", (base + k * 0.09).toFixed(2) + "s"); });
  }

  /* ---------- surgir (seções comuns) ---------- */
  var surgir = $$("[data-co]");
  if ("IntersectionObserver" in w && !reduzido) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("co-visivel"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    surgir.forEach(function (el) { io.observe(el); });
  } else surgir.forEach(function (el) { el.classList.add("co-visivel"); });

  /* ---------- canvas nítido ---------- */
  function preparar(canvas) {
    var ctx = canvas.getContext("2d"), dpr = Math.min(w.devicePixelRatio || 1, 2);
    function medir() {
      var r = canvas.getBoundingClientRect(); if (!r.width) return;
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); canvas._w = r.width; canvas._h = r.height;
    }
    medir();
    return { ctx: ctx, medir: medir };
  }
  function naTela(el, cb) {
    if (!("IntersectionObserver" in w)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { rootMargin: "120px 0px" }).observe(el);
  }
  var TEAL = "#40ADBD", TEAL_FORTE = "#1098AD", RUIM = "#F2738A", LINHA = "rgba(255,255,255,0.08)", TXT = "#959595";

  /* =========================================================
     GRÁFICO DO PROBLEMA (canvas) · Grafico.set(0..2)
     0 = barras bom/ruim · 1 = próximo mês incerto · 2 = linha previsível
     ========================================================= */
  var Grafico = (function () {
    var canvas = $(".co-grafico__canvas"); if (!canvas) return { set: function () {} };
    var estado = $("[data-grafico-estado]"), rotulo = $("[data-grafico-rotulo]");
    var p = preparar(canvas), ctx = p.ctx;
    var OSC = [0.62, 0.26, 0.72, 0.3, 0.66, 0.22, 0.7, 0.34, 0.6, 0.28];
    var PREV = [0.2, 0.26, 0.31, 0.38, 0.44, 0.5, 0.57, 0.64, 0.72, 0.82];
    var HOJE = 6, alvo = 0, atual = 0, visivel = false, raf = 0, t0 = 0, ultimoEstado = -1;
    var ESTADOS = [["Oscilando", false, "Vendas · mês a mês"], ["Próximo mês: ?", false, "Projeção de vendas"], ["Previsível", true, "Vendas · com lead todo mês"]];
    function rr(x, y, w2, h, r) { r = Math.min(r, h / 2, w2 / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w2, y, x + w2, y + h, r); ctx.arcTo(x + w2, y + h, x, y + h, r); ctx.lineTo(x, y + h); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath(); }
    function desenhar(s, tempo) {
      var W = canvas._w, H = canvas._h; if (!W) return;
      ctx.clearRect(0, 0, W, H);
      var esq = 14, dir = W - 14, topoY = 26, base = H - 30;
      ctx.strokeStyle = LINHA; ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) { var gy = topoY + (base - topoY) * g / 4; ctx.beginPath(); ctx.moveTo(esq, gy); ctx.lineTo(dir, gy); ctx.stroke(); }
      var n = OSC.length, passo = (dir - esq) / n;
      var x = function (k) { return esq + passo * (k + 0.5); };
      var y = function (v) { return base - (base - topoY) * v; };
      var kB = 1 - suave(0.3, 0.8, s), kL = suave(0.3, 0.8, s) * (1 - suave(1.3, 1.8, s)), kP = suave(1.3, 1.8, s);
      if (kB > 0.01) {
        ctx.globalAlpha = kB;
        var cresce = reduzido ? 1 : clamp((tempo - t0) / 900, 0, 1);
        for (var k = 0; k < n; k++) {
          var bom = OSC[k] > 0.45, h = (base - y(OSC[k])) * clamp(cresce * 1.6 - k * 0.06, 0, 1);
          ctx.fillStyle = bom ? TEAL : RUIM; var bw = passo * 0.56; rr(x(k) - bw / 2, base - h, bw, h, 6); ctx.fill();
          if (k < 4 && h > 10) { ctx.font = "700 11px Inter, Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillText(bom ? "BOM" : "RUIM", x(k), base - h - 8); }
        }
        ctx.globalAlpha = 1;
      }
      var kLinha = Math.max(kL, kP);
      if (kLinha > 0.01) {
        var pts = [], ate = kP > 0.01 ? n - 1 : HOJE;
        for (var j = 0; j <= ate; j++) pts.push([x(j), y(OSC[j] * (1 - kP) + PREV[j] * kP)]);
        if (kP > 0.01) {
          var gr = ctx.createLinearGradient(0, topoY, 0, base); gr.addColorStop(0, "rgba(16,152,173," + (0.35 * kP) + ")"); gr.addColorStop(1, "rgba(16,152,173,0)");
          ctx.beginPath(); ctx.moveTo(pts[0][0], base); pts.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); ctx.lineTo(pts[pts.length - 1][0], base); ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
        }
        ctx.globalAlpha = kLinha; ctx.strokeStyle = kP > 0.5 ? TEAL : "#E6E6E6"; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.lineCap = "round";
        ctx.beginPath(); pts.forEach(function (q, m) { if (m) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
        pts.forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], 3.5, 0, Math.PI * 2); ctx.fillStyle = kP > 0.5 ? TEAL : "#E6E6E6"; ctx.fill(); });
        ctx.globalAlpha = 1;
      }
      if (kL > 0.01) {
        var hx = x(HOJE), hy = y(OSC[HOJE]);
        ctx.globalAlpha = kL; ctx.setLineDash([3, 6]); ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(hx, topoY - 6); ctx.lineTo(hx, base); ctx.stroke();
        var bal = reduzido ? 0 : Math.sin(tempo / 700) * 0.03;
        [0.95, 0.8, 0.62, 0.45, 0.28, 0.12, 0.04].forEach(function (v, m) {
          var ex = dir - 6, ey = y(clamp(v + (m % 2 ? bal : -bal), 0, 1));
          ctx.strokeStyle = "rgba(242,115,138,0.75)"; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.setLineDash([]); ctx.fillStyle = RUIM; ctx.font = "800 15px Inter, Arial, sans-serif"; ctx.textAlign = "right"; ctx.fillText("?", ex - 2, ey - 6); ctx.setLineDash([3, 6]);
        });
        ctx.setLineDash([]);
        var pul = reduzido ? 0 : (tempo / 1200) % 1;
        ctx.beginPath(); ctx.arc(hx, hy, 6 + pul * 14, 0, Math.PI * 2); ctx.strokeStyle = "rgba(242,115,138," + (1 - pul) * 0.8 + ")"; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fillStyle = RUIM; ctx.fill();
        ctx.fillStyle = TXT; ctx.font = "700 11px Inter, Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillText("HOJE", hx, H - 10);
        ctx.globalAlpha = 1;
      }
      if (kP > 0.6) {
        var px = x(n - 1), py = y(PREV[n - 1]), pu = reduzido ? 0 : (tempo / 1400) % 1;
        ctx.globalAlpha = (kP - 0.6) / 0.4;
        ctx.beginPath(); ctx.arc(px, py, 7 + pu * 16, 0, Math.PI * 2); ctx.strokeStyle = "rgba(64,173,189," + (1 - pu) * 0.8 + ")"; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fillStyle = TEAL; ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (kB > 0.5 || kP > 0.5) {
        ctx.fillStyle = TXT; ctx.font = "600 10px Inter, Arial, sans-serif"; ctx.textAlign = "center";
        ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT"].forEach(function (m, k) { if (k % 2 === 0) ctx.fillText(m, x(k), H - 10); });
      }
    }
    function quadro(tempo) {
      raf = 0;
      if (!t0) t0 = tempo;
      atual += (alvo - atual) * (reduzido ? 1 : 0.14);
      if (Math.abs(alvo - atual) < 0.001) atual = alvo;
      var e = alvo < 0.5 ? 0 : alvo < 1.5 ? 1 : 2;
      if (e !== ultimoEstado) { ultimoEstado = e; if (estado) { estado.textContent = ESTADOS[e][0]; estado.classList.toggle("bom", ESTADOS[e][1]); } if (rotulo) rotulo.textContent = ESTADOS[e][2]; }
      desenhar(atual, tempo);
      if (visivel && !reduzido) raf = requestAnimationFrame(quadro);
    }
    function pedir() { if (!raf) raf = requestAnimationFrame(quadro); }
    naTela(canvas, function (v) { visivel = v; if (v) pedir(); });
    w.addEventListener("resize", function () { p.medir(); pedir(); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(pedir);
    return { set: function (v) { alvo = clamp(v, 0, 2); pedir(); }, medir: p.medir, reiniciar: function () { t0 = 0; } };
  })();

  /* =========================================================
     FUNIL (canvas) · Funil.modo("sem" | "com")
     ========================================================= */
  var Funil = (function () {
    var canvas = $(".co-funil__canvas"); if (!canvas) return { modo: function () {} };
    var p = preparar(canvas), ctx = p.ctx, pills = $$("[data-modo]");
    var modo = "sem", visivel = false, raf = 0, ultimo = 0, gerar = 0, parts = [], cont = { leads: 0, vendas: 0 };
    function trocar(m) {
      if (m === modo && pills.some(function (b) { return b.classList.contains("ativo"); })) return;
      modo = m; cont = { leads: 0, vendas: 0 };
      parts.forEach(function (q) { if (!q.saiu) q.escapa = m === "sem" && Math.random() < 0.72; });
      pills.forEach(function (b) { b.classList.toggle("ativo", b.getAttribute("data-modo") === m); });
      if (reduzido) estatico();
    }
    function geo() { var W = canvas._w, H = canvas._h; return { W: W, H: H, cx: W / 2, topo: 34, boca: W * 0.42, pescoco: W * 0.09, meio: H * 0.5, fundo: H * 0.74, baseY: H - 26 }; }
    function larg(g, yy) { if (yy <= g.topo) return g.boca; if (yy >= g.fundo) return g.pescoco; return g.boca + (g.pescoco - g.boca) * ((yy - g.topo) / (g.fundo - g.topo)); }
    function nova(g) { return { x: g.cx + (Math.random() * 2 - 1) * g.boca * 0.85, y: g.topo - 10, vx: 0, vy: 40 + Math.random() * 30, escapa: modo === "sem" && Math.random() < 0.72, saiu: false, vida: 1, r: 3 + Math.random() * 1.6 }; }
    function pill(x, y, w2, h) { var r = h / 2; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w2, y, x + w2, y + h, r); ctx.arcTo(x + w2, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w2, y, r); ctx.closePath(); }
    function base(g) {
      ctx.clearRect(0, 0, g.W, g.H);
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.beginPath();
      ctx.moveTo(g.cx - g.boca, g.topo); ctx.lineTo(g.cx - g.pescoco, g.fundo); ctx.lineTo(g.cx - g.pescoco, g.fundo + 26);
      ctx.moveTo(g.cx + g.boca, g.topo); ctx.lineTo(g.cx + g.pescoco, g.fundo); ctx.lineTo(g.cx + g.pescoco, g.fundo + 26); ctx.stroke();
      var my = g.meio, mw = larg(g, my);
      ctx.setLineDash(modo === "sem" ? [6, 6] : []); ctx.strokeStyle = modo === "sem" ? RUIM : TEAL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(g.cx - mw, my); ctx.lineTo(g.cx + mw, my); ctx.stroke(); ctx.setLineDash([]);
      var rot = modo === "sem" ? "SEM FUNIL" : "COM FUNIL"; ctx.font = "800 11px Inter, Arial, sans-serif"; var tw = ctx.measureText(rot).width + 20;
      ctx.fillStyle = modo === "sem" ? RUIM : TEAL_FORTE; pill(g.cx - tw / 2, my - 12, tw, 24); ctx.fill();
      ctx.fillStyle = "#0A0A0A"; ctx.textAlign = "center"; ctx.fillText(rot, g.cx, my + 4);
      var taxa = cont.leads ? Math.round(cont.vendas / cont.leads * 100) : 0;
      ctx.fillStyle = "#B7B7B7"; ctx.font = "600 12px Inter, Arial, sans-serif"; ctx.textAlign = "left"; ctx.fillText("Leads: " + cont.leads, 6, 16);
      ctx.textAlign = "right"; ctx.fillStyle = modo === "sem" ? RUIM : TEAL; ctx.fillText(cont.leads >= 8 ? "Chegam ao CRM: " + taxa + "%" : "Chegam ao CRM: …", g.W - 6, 16);
    }
    function estatico() {
      var g = geo(); if (!g.W) return;
      cont = modo === "sem" ? { leads: 20, vendas: 5 } : { leads: 20, vendas: 17 }; base(g);
      for (var k = 0; k < 14; k++) {
        var yy = g.topo + (g.fundo - g.topo) * (k / 14), hw = larg(g, yy) * 0.7, fora = modo === "sem" && yy > g.meio && k % 3 !== 0;
        ctx.beginPath(); ctx.arc(fora ? g.cx + (k % 2 ? 1 : -1) * (hw + 40) : g.cx + Math.sin(k * 2.3) * hw, yy, 4, 0, Math.PI * 2);
        ctx.fillStyle = fora ? RUIM : (yy > g.meio ? TEAL : "#E6E6E6"); ctx.fill();
      }
    }
    function quadro(t) {
      raf = 0; var g = geo(); if (!g.W) { p.medir(); if (visivel) raf = requestAnimationFrame(quadro); return; }
      var dt = Math.min(0.05, ultimo ? (t - ultimo) / 1000 : 0.016); ultimo = t;
      gerar += dt; if (gerar > 0.2) { gerar = 0; parts.push(nova(g)); cont.leads++; }
      base(g);
      parts.forEach(function (q) {
        if (q.saiu) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 220 * dt; q.vida -= dt * 1.4; }
        else {
          q.y += q.vy * dt; q.vy = Math.min(q.vy + 60 * dt, 140);
          var hw = larg(g, q.y) - q.r - 2; q.x += (g.cx - q.x) * 0.9 * dt; q.x = clamp(q.x, g.cx - hw, g.cx + hw);
          if (q.escapa && q.y > g.meio) { q.saiu = true; q.vx = (q.x < g.cx ? -1 : 1) * (90 + Math.random() * 90); q.vy = -60; }
          if (!q.escapa && !q.contou && q.y > g.fundo + 26) { q.contou = true; cont.vendas++; }
          if (q.y > g.baseY + 6) q.vida = 0;
        }
        ctx.globalAlpha = clamp(q.vida, 0, 1); ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
        ctx.fillStyle = q.saiu ? RUIM : (q.y > g.meio ? TEAL : "#E6E6E6"); ctx.fill();
      });
      ctx.globalAlpha = 1; parts = parts.filter(function (q) { return q.vida > 0; });
      if (visivel) raf = requestAnimationFrame(quadro);
    }
    naTela(canvas, function (v) { visivel = v; if (reduzido) { p.medir(); estatico(); return; } if (v && !raf) { ultimo = 0; raf = requestAnimationFrame(quadro); } });
    w.addEventListener("resize", function () { p.medir(); if (reduzido) estatico(); });
    trocar("sem");
    return { modo: trocar, medir: p.medir };
  })();

  /* =========================================================
     CENAS PRESAS (GSAP + ScrollTrigger)
     ========================================================= */
  var cenas = {}, paradas = [];
  function rectEm(el, ref) { var a = el.getBoundingClientRect(), b = ref.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
  // letras que se desfazem (saem para cima, giram, desfocam) e letras que se montam (vêm espalhadas)
  // "partida": começa sempre das letras no lugar (usado no hero, que tem animação de entrada própria;
  // sem isso, uma letra ainda entrando quando a página termina de carregar podia ficar invisível)
  function desfazer(tl, letras, pos, dur, partida) {
    var para = { x: function () { return rnd(-140, 140); }, y: function () { return rnd(-260, -40); }, rotation: function () { return rnd(-70, 70); }, opacity: 0, filter: "blur(6px)", ease: "power2.in", duration: dur || 1, stagger: { each: 0.004, from: "random" } };
    if (partida) { para.immediateRender = false; tl.fromTo(letras, { x: 0, y: 0, rotation: 0, opacity: 1, filter: "blur(0px)" }, para, pos); }
    else tl.to(letras, para, pos);
  }
  function montar(tl, letras, pos, dur) {
    tl.fromTo(letras, { x: function () { return rnd(-160, 160); }, y: function () { return rnd(40, 220); }, rotation: function () { return rnd(-60, 60); }, opacity: 0, filter: "blur(6px)" },
      { x: 0, y: 0, rotation: 0, opacity: 1, filter: "blur(0px)", ease: "power3.out", duration: dur || 1, stagger: { each: 0.004, from: "random" }, immediateRender: true }, pos);
    // immediateRender: as letras já nascem espalhadas e invisíveis (sem isso, o título do vídeo
    // aparecia inteiro no meio da transição e só depois "se montava")
  }

  if (comGsap && w.innerHeight >= 520) {
    html.classList.add("co-pin");
    if (w.NA_lenis) { w.NA_lenis.on("scroll", ST.update); }
    ST.config({ ignoreMobileResize: true });
    Grafico.medir(); Funil.medir();

    /* ---------- CENA 1: hero se desfaz → vídeo → problema ---------- */
    (function () {
      var cena = $('[data-cena="abertura"]'); if (!cena) return;
      var palco = $(".co-palco", cena), hero = $('[data-camada="hero"]', cena), vid = $('[data-camada="video"]', cena), prob = $('[data-camada="problema"]', cena);
      var caixa = $("[data-colchete]", cena), conteudo = $("[data-colchete-conteudo]", cena), bracketsCaixa = $$(".co-colchete__b", caixa);
      var moldura = $("[data-moldura]", cena), painel = $("[data-painel]", cena), barra = $("[data-progresso]", cena);
      var celular = $("[data-celular]", vid), corpo = $("[data-celular-corpo]", vid);
      var letrasVideo = partir($("h2", vid));
      var vidResto = [$(".co-eyebrow", vid), $(".co-lead", vid), $(".co-video__acoes", vid)].filter(Boolean);
      var passos = $$(".co-passo", prob), letrasPassos = passos.map(function (p) { return partir($("h2", p)); });
      var outros = $$("[data-hero-extra]", hero); // invólucros: a entrada anima o que está dentro
      var grafico = { p: 0 };
      function molduraEm(el, pad) { var r = rectEm(el, palco); return { x: r.x - pad, y: r.y - 6, width: r.w + pad * 2, height: r.h + 12 }; }
      function irPara(el, pad) {
        return { x: function () { return molduraEm(el, pad).x; }, y: function () { return molduraEm(el, pad).y; },
          width: function () { return molduraEm(el, pad).width; }, height: function () { return molduraEm(el, pad).height; } };
      }
      // TEMPOS (unidades da linha do tempo): vídeo na tela entre V0 e V1; o problema começa em P
      var V0 = 1.15, V1 = 4.75, P = 4.8 - 1.6; // P = deslocamento das etapas do problema (antes começavam em 1.6)

      gsap.set([vid, prob], { autoAlpha: 0 });
      gsap.set([painel, $(".co-eyebrow", prob)], { autoAlpha: 0 });
      passos.forEach(function (p) { gsap.set(p, { autoAlpha: 0 }); });

      var tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
        trigger: cena, start: "top top", end: function () { return "+=" + Math.round(w.innerHeight * 4.7); },
        pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: function (s) {
          if (s.progress > 0.002 && entradaHero) { entradaHero.progress(1); entradaHero = null; }
          if (w.NA_tinta && w.NA_tinta.dispersao) w.NA_tinta.dispersao(s.progress / 0.14);
          var t = tl.time(); if (w.NA_video) w.NA_video.naTela(s.isActive && t > V0 && t < V1);
        },
        onToggle: function (s) {
          if (w.NA_tinta && w.NA_tinta.dispersao) w.NA_tinta.dispersao(s.isActive ? s.progress / 0.14 : null);
          if (!s.isActive && w.NA_video) w.NA_video.naTela(false);
        }
      } });
      cenas.abertura = tl.scrollTrigger;
      // PARADAS: pontos em que a cena fica "inteira" (nada no meio de uma transição).
      // Se a pessoa para de rolar no meio de um efeito, a página termina o movimento até a próxima parada.
      cenas.tempos = { video: 3.2, problema: 2.7 + P };
      paradas.push({ st: tl.scrollTrigger, tempos: [0, 3.2, 2.7 + P, 5.15 + P, 8.1 + P] });

      // 1) o hero se desfaz (valores de partida explícitos: não dependem da animação de entrada)
      desfazer(tl, letrasHero, 0, 1, true);
      tl.fromTo(outros, { y: 0, opacity: 1, filter: "blur(0px)" }, { y: -40, opacity: 0, filter: "blur(6px)", duration: 0.7, stagger: 0.08, ease: "power2.in", immediateRender: false }, 0.05);
      // 2) os colchetes soltam as informações e viajam até emoldurar o celular
      tl.set(moldura, Object.assign({ opacity: 1 }, irPara(caixa, 0)), 0.55);
      tl.set(bracketsCaixa, { opacity: 0 }, 0.55);
      tl.fromTo(conteudo, { opacity: 1, scale: 1, filter: "blur(0px)" }, { opacity: 0, scale: 0.96, filter: "blur(4px)", duration: 0.5, ease: "power2.in", immediateRender: false }, 0.55);
      tl.set(vid, { autoAlpha: 1 }, 0.9);
      tl.to(moldura, Object.assign({ duration: 1, ease: "power3.inOut" }, irPara(celular, 22)), 0.9);
      tl.set(hero, { autoAlpha: 0 }, 1.2);
      // 3) o celular gira e se endireita; o título se monta com as letras do hero
      tl.fromTo(corpo, { opacity: 0, scale: 0.86, rotationY: -28, rotationX: 10, y: 40 }, { opacity: 1, scale: 1, rotationY: 0, rotationX: 0, y: 0, duration: 1, ease: "power3.out", immediateRender: true }, 1.1);
      tl.fromTo($(".co-eyebrow", vid), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 1.3);
      montar(tl, letrasVideo, 1.3, 0.9);
      tl.fromTo(vidResto.slice(1), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.12 }, 1.8);
      tl.to({}, { duration: 1.7 }, 2.4); // tempo para assistir: o vídeo toca sem som enquanto está aqui
      // 4) o vídeo se desfaz e os colchetes seguem para o gráfico
      desfazer(tl, letrasVideo, 4.1, 0.7);
      tl.to(vidResto, { opacity: 0, y: -24, filter: "blur(5px)", duration: 0.5, stagger: 0.06, ease: "power2.in" }, 4.1);
      tl.to(corpo, { opacity: 0, scale: 0.9, rotationY: 22, y: -30, duration: 0.7, ease: "power2.in" }, 4.2);
      tl.set(prob, { autoAlpha: 1 }, 4.3);
      tl.to(moldura, Object.assign({ duration: 1, ease: "power3.inOut" }, irPara(painel, 26)), 4.2);
      tl.set(vid, { autoAlpha: 0 }, 4.95);
      // 5) o problema: gráfico oscilando → próximo mês incerto → previsível
      tl.fromTo(painel, { autoAlpha: 0, clipPath: "inset(0 50% 0 50% round 18px)" }, { autoAlpha: 1, clipPath: "inset(0 0% 0 0% round 18px)", duration: 0.6, ease: "power3.out", onStart: Grafico.reiniciar }, 1.6 + P);
      tl.to($(".co-eyebrow", prob), { autoAlpha: 1, duration: 0.3 }, 1.7 + P);
      tl.set(passos[0], { autoAlpha: 1 }, 1.7 + P);
      montar(tl, letrasPassos[0], 1.7 + P, 0.9);
      tl.fromTo($("p", passos[0]), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 }, 2.1 + P);
      tl.to(grafico, { p: 1, duration: 2.2, onUpdate: function () { Grafico.set(grafico.p); } }, 2.8 + P);
      desfazer(tl, letrasPassos[0], 3.6 + P, 0.6); tl.to($("p", passos[0]), { opacity: 0, y: -16, duration: 0.4 }, 3.6 + P); tl.set(passos[0], { autoAlpha: 0 }, 4.25 + P);
      tl.set(passos[1], { autoAlpha: 1 }, 4.1 + P); montar(tl, letrasPassos[1], 4.1 + P, 0.8); tl.fromTo($("p", passos[1]), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 }, 4.5 + P);
      tl.to(grafico, { p: 2, duration: 2.2, onUpdate: function () { Grafico.set(grafico.p); } }, 5.4 + P);
      desfazer(tl, letrasPassos[1], 6.2 + P, 0.6); tl.to($("p", passos[1]), { opacity: 0, y: -16, duration: 0.4 }, 6.2 + P); tl.set(passos[1], { autoAlpha: 0 }, 6.85 + P);
      tl.set(passos[2], { autoAlpha: 1 }, 6.7 + P); montar(tl, letrasPassos[2], 6.7 + P, 0.8); tl.fromTo($("p", passos[2]), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 }, 7.1 + P);
      tl.to({}, { duration: 0.9 }, 7.7 + P); // respiro antes de soltar
      tl.fromTo(barra, { scaleX: 0 }, { scaleX: 1, duration: tl.duration() }, 0);
    })();

    /* ---------- CENA 2: causa → funil → time de vendas → solução ---------- */
    (function () {
      var cena = $('[data-cena="cadeia"]'); if (!cena) return;
      var palco = $(".co-palco", cena);
      var C = $('[data-camada="causa"]', cena), F = $('[data-camada="funil"]', cena), Q = $('[data-camada="quem"]', cena), S = $('[data-camada="solucao"]', cena);
      var cartoes = $$("[data-cartao]", C), fig = $("[data-funil-fig]", F), etapas = $("[data-etapas]", S), itens = $$(".co-etapa", S), barra = $("[data-progresso]", cena);
      var L = { c: partir($(".co-h2", C)), f: partir($(".co-h2", F)), q: partir($(".co-h2", Q)), s: partir($(".co-h2", S)) };
      etapas.setAttribute("data-pin", "");
      gsap.set([F, Q, S], { autoAlpha: 0 });
      gsap.set(itens, { autoAlpha: 0, y: 30 });
      var proxy = { prog: 0 };
      function alvoBoca(el) { // posição da boca do funil relativa ao cartão
        var a = el.getBoundingClientRect(), f = fig.getBoundingClientRect();
        return { x: f.left + f.width / 2 - (a.left + a.width / 2), y: f.top + f.height * 0.12 - (a.top + a.height / 2) };
      }
      var tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
        trigger: cena, start: "top top", end: function () { return "+=" + Math.round(w.innerHeight * 4.6); },
        pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: function () { Funil.modo(tl.time() < 3.4 + ESPERA ? "sem" : "com"); }
      } });
      cenas.cadeia = tl.scrollTrigger;
      // paradas (tempo da linha principal = tempo interno + 1.3 de espera): causa, funil sem, funil com, quem, solução
      paradas.push({ st: tl.scrollTrigger, tempos: [0.65, 3.9, 5.3, 7.6, 11.1] });
      var principal = tl, ESPERA = 1.3; // a causa fica parada na tela antes de se desfazer
      tl = gsap.timeline({ defaults: { ease: "none" } });
      // 1) a causa se desfaz e os cartões caem no funil
      desfazer(tl, L.c, 0.5, 0.8);
      tl.to([$(".co-eyebrow", C), $(".co-lead", C)], { opacity: 0, y: -30, filter: "blur(5px)", duration: 0.6, ease: "power2.in" }, 0.5);
      tl.set(F, { autoAlpha: 1 }, 0.6);
      tl.set([$(".co-funil__txt", F)], { autoAlpha: 0 }, 0.6);
      tl.fromTo(fig, { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: "power3.out" }, 0.7);
      tl.to(cartoes, { x: function (i, el) { return alvoBoca(el).x; }, y: function (i, el) { return alvoBoca(el).y; }, scale: 0.06, rotation: function () { return rnd(-40, 40); }, borderRadius: "50%", opacity: 0, duration: 1.1, ease: "power3.in", stagger: 0.12 }, 0.9);
      tl.set(C, { autoAlpha: 0 }, 2.3);
      // 2) funil: sem funil → com funil (o lead chega qualificado ao CRM)
      tl.set($(".co-funil__txt", F), { autoAlpha: 1 }, 1.6);
      tl.fromTo($(".co-eyebrow", F), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 1.6);
      montar(tl, L.f, 1.6, 0.8);
      tl.fromTo([$$(".co-funil__txt > p", F)], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }, 2.0);
      tl.to({}, { duration: 2 }, 2.4); // a pessoa vê os leads escapando, depois chegando
      // 3) o lead chega na porta do time de vendas
      desfazer(tl, L.f, 4.4, 0.7);
      tl.to($$(".co-funil__txt > p", F), { opacity: 0, y: -20, duration: 0.5 }, 4.4);
      tl.to(fig, { xPercent: -60, scale: 0.6, autoAlpha: 0, duration: 0.8, ease: "power2.in" }, 4.6);
      tl.set(F, { autoAlpha: 0 }, 5.4);
      tl.set(Q, { autoAlpha: 1 }, 4.9);
      tl.fromTo([$(".co-eyebrow", Q), $(".co-lead", Q)], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.2 }, 5.0);
      montar(tl, L.q, 4.95, 0.9);
      tl.fromTo($$(".co-lista", Q), { opacity: 0, x: 80 }, { opacity: 1, x: 0, duration: 0.7, stagger: 0.15, ease: "power3.out" }, 5.3);
      tl.to({}, { duration: 1 }, 6.0);
      // 4) vira a solução: Atrair → Qualificar → Entregar
      desfazer(tl, L.q, 7.0, 0.7);
      tl.to([$(".co-eyebrow", Q), $(".co-lead", Q)], { opacity: 0, y: -24, duration: 0.5 }, 7.0);
      tl.to($$(".co-lista", Q), { opacity: 0, x: -60, duration: 0.6, stagger: 0.1, ease: "power2.in" }, 7.0);
      tl.set(Q, { autoAlpha: 0 }, 7.8);
      tl.set(S, { autoAlpha: 1 }, 7.4);
      tl.fromTo([$(".co-eyebrow", S), $(".co-lead", S)], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.2 }, 7.5);
      montar(tl, L.s, 7.45, 0.9);
      tl.to(itens, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.45, ease: "power3.out" }, 8.0);
      tl.fromTo(proxy, { prog: 0 }, { prog: 1, duration: 1.4, onUpdate: function () {
        etapas.style.setProperty("--prog", proxy.prog.toFixed(3));
        itens.forEach(function (el, k) { el.classList.toggle("aceso", proxy.prog >= k / (itens.length - 1) * 0.96); });
      } }, 8.1);
      tl.to({}, { duration: 0.9 }, 9.5);
      principal.to({}, { duration: ESPERA }, 0).add(tl, ESPERA);
      principal.fromTo(barra, { scaleX: 0 }, { scaleX: 1, duration: principal.duration() }, 0);
      tl = principal;
    })();

    // links do menu que apontam para dentro das cenas presas
    var ALVOS = {
      "#video": function () { var s = cenas.abertura; return s && s.start + (s.end - s.start) * (cenas.tempos.video / (s.animation ? s.animation.duration() : 13)); },
      "#problema": function () { var s = cenas.abertura; return s && s.start + (s.end - s.start) * (cenas.tempos.problema / (s.animation ? s.animation.duration() : 13)); },
      "#causa": function () { var s = cenas.cadeia; return s && s.start; },
      "#solucao": function () { var s = cenas.cadeia; return s && s.start + (s.end - s.start) * (11.1 / (s.animation ? s.animation.duration() : 11.7)); }
    };
    doc.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      var f = ALVOS[a.getAttribute("href")]; if (!f) return;
      var y = f(); if (y == null) return;
      e.preventDefault(); e.stopPropagation();
      if (w.NA_rolar) w.NA_rolar(y, true); else w.scrollTo({ top: y, behavior: "smooth" });
    }, true);

    // clicar no vídeo no meio da transição: a página completa o movimento até o vídeo parado na tela
    w.NA_irVideo = function () {
      var y = ALVOS["#video"](); if (y == null) return;
      var s = cenas.abertura; if (!s || w.scrollY < s.start - 2 || w.scrollY > s.end) return;
      if (Math.abs(w.scrollY - y) > 24 && w.NA_rolar) w.NA_rolar(y, true);
    };

    /* ---------- paradas + dica "role para continuar" ---------- */
    (function () {
      var ultimoY = w.scrollY, dir = 1, timer = 0, dicaTimer = 0, assentando = false;
      var dica = doc.createElement("div");
      dica.className = "co-dica"; dica.setAttribute("aria-hidden", "true");
      dica.innerHTML = '<span>Role para continuar</span><svg viewBox="0 0 24 24"><path d="M12 5v14m-6-6 6 6 6-6"/></svg>';
      doc.body.appendChild(dica);
      function cenaAtual() {
        var y = w.scrollY;
        for (var i = 0; i < paradas.length; i++) { var st = paradas[i].st; if (st && y > st.start + 2 && y < st.end - 2) return paradas[i]; }
        return null;
      }
      function yDe(pr, t) { var st = pr.st, d = pr.dur || (st.animation ? st.animation.duration() : 1); return st.start + (st.end - st.start) * (t / d); }
      function assentar() {
        if (html.classList.contains("co-travado") || w.NA_semParadas) return; // NA_semParadas: usado nos testes
        if (w.NA_lenis && w.NA_lenis.isScrolling) { timer = setTimeout(assentar, 120); return; }
        var pr = cenaAtual(); if (!pr) { assentando = false; return; }
        var y = w.scrollY, alvo = null, perto = 18;
        var ys = pr.tempos.map(function (t) { return yDe(pr, t); });
        if (ys.some(function (v) { return Math.abs(v - y) < perto; })) { assentando = false; mostrarDica(); return; }
        // segue para a próxima parada no sentido em que a pessoa rolava
        if (dir > 0) { for (var i = 0; i < ys.length; i++) if (ys[i] > y) { alvo = ys[i]; break; } if (alvo == null) alvo = pr.st.end + 1; }
        else { for (var j = ys.length - 1; j >= 0; j--) if (ys[j] < y) { alvo = ys[j]; break; } if (alvo == null) alvo = pr.st.start - 1; }
        assentando = true;
        if (w.NA_lenis) w.NA_lenis.scrollTo(alvo, { duration: clamp(Math.abs(alvo - y) / 900, 0.6, 1.4), easing: function (x) { return 1 - Math.pow(1 - x, 3); }, onComplete: function () { assentando = false; mostrarDica(); } });
        else w.scrollTo({ top: alvo, behavior: "smooth" });
      }
      function mostrarDica() {
        clearTimeout(dicaTimer);
        dicaTimer = setTimeout(function () { if (cenaAtual() && !html.classList.contains("co-travado")) dica.classList.add("on"); }, 2600);
      }
      w.addEventListener("scroll", function () {
        var y = w.scrollY;
        if (!assentando && Math.abs(y - ultimoY) > 1) dir = y > ultimoY ? 1 : -1;
        ultimoY = y;
        dica.classList.remove("on"); clearTimeout(dicaTimer);
        clearTimeout(timer); timer = setTimeout(assentar, 200);
      }, { passive: true });
    })();

    w.addEventListener("load", function () { ST.refresh(); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { ST.refresh(); });
  } else {
    /* ---------- sem cenas presas: o gráfico e o funil seguem a rolagem de forma simples ---------- */
    (function () {
      var passos = $$(".co-passo"); if (!passos.length) return;
      function atualizar() {
        var meio = w.innerHeight * 0.6, s = 0;
        passos.forEach(function (el, k) { if (!k) return; var r = el.getBoundingClientRect(); s += clamp((meio - r.top) / (r.height * 0.8), 0, 1); });
        Grafico.set(reduzido ? Math.round(s) : s);
      }
      w.addEventListener("scroll", atualizar, { passive: true }); atualizar();
      var fig = $("[data-funil-fig]");
      if (fig && "IntersectionObserver" in w) new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { Funil.modo("sem"); setTimeout(function () { Funil.modo("com"); }, reduzido ? 0 : 4500); }
      }, { threshold: 0.6 }).observe(fig);
    })();
  }

  /* =========================================================
     COMO COMEÇAMOS · Three.js (carregado só quando a seção chega perto)
     ========================================================= */
  (function () {
    var secao = $('[data-cena="como"]'); if (!secao) return;
    var canvas = $(".co-branco__canvas", secao), degraus = $$("[data-degrau]", secao);
    var teste = doc.createElement("canvas"), temGL = false;
    try { temGL = !!(teste.getContext("webgl2") || teste.getContext("webgl")); } catch (e) {}
    if (!temGL || reduzido || !comGsap || !html.classList.contains("co-pin")) return; // lista simples, sem 3D
    html.classList.add("co-3d");
    var prog = { v: 0 }, iniciado = false, api = null;
    var INICIO = [0.05, 0.2, 0.35, 0.5]; // quando cada degrau se monta (0 a 1)
    var stComo = ST.create({
      trigger: secao, start: "top top", end: function () { return "+=" + Math.round(w.innerHeight * 2.4); },
      pin: true, scrub: 0.8, invalidateOnRefresh: true,
      onUpdate: function (s) {
        prog.v = s.progress;
        degraus.forEach(function (li, k) { li.classList.toggle("ativo", s.progress >= INICIO[k] + 0.12); });
        if (api) api.progresso(s.progress);
      }
    });
    paradas.push({ st: stComo, dur: 1, tempos: [0, 0.86] });
    function carregar() {
      if (iniciado) return; iniciado = true;
      var s = doc.createElement("script"); s.src = "../assets/js/vendor/three.min.js"; s.async = true;
      s.onload = function () { try { api = cena3d(w.THREE, canvas, secao); api.progresso(prog.v); } catch (e) { html.classList.remove("co-3d"); ST.refresh(); } };
      doc.head.appendChild(s);
    }
    if ("IntersectionObserver" in w) new IntersectionObserver(function (es) { if (es[0].isIntersecting) carregar(); }, { rootMargin: "150% 0px" }).observe(secao);
    else carregar();
  })();

  function cena3d(THREE, canvas, secao) {
    var celular = w.innerWidth < 768;
    var N = celular ? 5200 : 9000;
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    var dpr = Math.min(w.devicePixelRatio || 1, celular ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    // quatro degraus subindo da esquerda para a direita + a linha que liga os topos
    var DEG = 4, LARG = 2.3, PROF = 1.7, ALT = 0.32, PASSO_X = 2.75, PASSO_Y = 1.05;
    var caos = new Float32Array(N * 3), alvo = new Float32Array(N * 3), info = new Float32Array(N * 2);
    for (var i = 0; i < N; i++) {
      // caos: nuvem achatada e larga
      var r = Math.pow(Math.random(), 0.6) * 7.5, a = Math.random() * Math.PI * 2;
      caos[i * 3] = Math.cos(a) * r * 1.4; caos[i * 3 + 1] = (Math.random() - 0.5) * 6 + 1.2; caos[i * 3 + 2] = Math.sin(a) * r * 0.6;
      var k, x, y, z, u = Math.random();
      if (i < N * 0.08) { // linha previsível acima dos degraus (monta por último)
        k = 4; var t = Math.random(); x = -PASSO_X * 1.5 + t * PASSO_X * 3; y = 0.55 + t * PASSO_Y * 3 + ALT + 0.45 + Math.sin(t * 3.14) * 0.15; z = PROF / 2 + 0.02 + (Math.random() - 0.5) * 0.05;
      } else {
        k = Math.floor(Math.random() * DEG);
        var cx = -PASSO_X * 1.5 + k * PASSO_X, cy = k * PASSO_Y;
        if (u < 0.62) { x = cx + (Math.random() - 0.5) * LARG; y = cy + ALT; z = (Math.random() - 0.5) * PROF; }            // topo
        else if (u < 0.9) { x = cx + (Math.random() - 0.5) * LARG; y = cy + Math.random() * ALT; z = PROF / 2; }           // frente
        else { x = cx + (Math.random() < 0.5 ? -LARG / 2 : LARG / 2); y = cy + Math.random() * ALT; z = (Math.random() - 0.5) * PROF; } // laterais
        // coluna: o degrau "apoia" no chão (pontos mais esparsos)
        if (Math.random() < 0.12) { y = Math.random() * (cy + ALT); z = PROF / 2; x = cx + (Math.random() - 0.5) * LARG; }
      }
      alvo[i * 3] = x; alvo[i * 3 + 1] = y; alvo[i * 3 + 2] = z;
      info[i * 2] = k; info[i * 2 + 1] = Math.random();
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(caos, 3));
    geo.setAttribute("aAlvo", new THREE.BufferAttribute(alvo, 3));
    geo.setAttribute("aInfo", new THREE.BufferAttribute(info, 2));
    var mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uProg: { value: 0 }, uTempo: { value: 0 }, uDpr: { value: dpr }, uEscala: { value: 1 } },
      vertexShader: [
        "attribute vec3 aAlvo; attribute vec2 aInfo;",
        "uniform float uProg; uniform float uTempo; uniform float uDpr; uniform float uEscala;",
        "varying float vT; varying float vK; varying float vR;",
        "void main(){",
        "  float k = aInfo.x; float r = aInfo.y;",
        "  float ini = k < 3.5 ? 0.05 + k * 0.15 : 0.62;", // termina em ~0.78: o fim da cena fica parado com a escada e o traço prontos
        "  float t = smoothstep(ini, ini + 0.16, uProg + (r - 0.5) * 0.06);",
        "  vec3 deriva = vec3(sin(uTempo * 0.4 + r * 40.0), cos(uTempo * 0.33 + r * 23.0), sin(uTempo * 0.27 + r * 11.0)) * 0.35;",
        "  vec3 p = mix(position + deriva, aAlvo, t);",
        "  p.y += sin(t * 3.14159) * (0.6 + r);",
        "  p += vec3(0.0, sin(uTempo * 1.2 + aAlvo.x * 2.0) * 0.015, 0.0) * t;",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  gl_PointSize = mix(2.2, 3.0 + step(3.5, k) * 1.4, t) * uDpr * uEscala * (9.0 / -mv.z);",
        "  vT = t; vK = k; vR = r;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "varying float vT; varying float vK; varying float vR;",
        "void main(){",
        "  vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard;",
        "  float a = smoothstep(0.5, 0.2, d);",
        "  vec3 cinza = vec3(0.30, 0.36, 0.38);",
        "  vec3 azul = mix(vec3(0.027, 0.25, 0.29), vec3(0.063, 0.6, 0.68), vK / 3.0);",
        "  if (vK > 3.5) azul = vec3(0.25, 0.68, 0.74);",
        "  vec3 cor = mix(cinza, azul, vT);",
        "  gl_FragColor = vec4(cor, a * mix(0.5, 0.95, vT));",
        "}"
      ].join("\n")
    });
    var pontos = new THREE.Points(geo, mat);
    var grupo = new THREE.Group(); grupo.add(pontos); scene.add(grupo);
    var alvoProg = 0, atual = 0, visivel = false, raf = 0, mouse = { x: 0, y: 0 }, mx = 0, my = 0;
    function medir() {
      var r = canvas.getBoundingClientRect(); if (!r.width) return;
      renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
      mat.uniforms.uEscala.value = Math.min(1.4, Math.max(0.75, r.height / 800));
      celular = r.width / r.height < 1.1; // retrato (celular ou tablet em pé): escada mais estreita
    }
    function quadro(ms) {
      raf = 0;
      atual += (alvoProg - atual) * 0.1;
      mx += (mouse.x - mx) * 0.05; my += (mouse.y - my) * 0.05;
      mat.uniforms.uProg.value = atual; mat.uniforms.uTempo.value = ms / 1000;
      // câmera: começa de frente e afasta/gira um pouco enquanto a escada se monta
      var cam = Math.min(1, atual / 0.8), ang = -0.4 + cam * 0.45 + mx * 0.1, dist = (celular ? 23 : 16.5) - cam * 1.2;
      camera.position.set(Math.sin(ang) * dist, 3.2 + cam * 1.2 - my * 0.6, Math.cos(ang) * dist);
      camera.lookAt(celular ? 0.3 : -0.9, celular ? 1.8 : 1.8, 0);
      grupo.scale.x = celular ? 0.5 : 1;
      renderer.render(scene, camera);
      if (visivel) raf = requestAnimationFrame(quadro);
    }
    medir();
    w.addEventListener("resize", medir);
    secao.addEventListener("pointermove", function (e) { mouse.x = e.clientX / w.innerWidth * 2 - 1; mouse.y = e.clientY / w.innerHeight * 2 - 1; });
    naTela(secao, function (v) { visivel = v; if (v && !raf) raf = requestAnimationFrame(quadro); });
    return { progresso: function (v) { alvoProg = v; if (!raf) raf = requestAnimationFrame(quadro); } };
  }

  /* =========================================================
     FORMULÁRIO EM POP-UP
     ========================================================= */
  var Modal = (function () {
    var modal = $("#formulario"); if (!modal) return { abrir: function () {} };
    var caixa = $("[data-modal-caixa]", modal), moldura = $("[data-modal-moldura]", modal), fundo = $(".co-modal__fundo", modal);
    var origemFoco = null, origemRect = null, aberto = false;
    function focaveis() { return $$('a[href], button:not([disabled]), input:not([type="hidden"]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])', caixa).filter(function (el) { return el.offsetParent !== null; }); }
    function rectMoldura(r) { var pad = 14; return { left: r.left - pad, top: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 }; }
    function abrir(origem, posicao) {
      if (aberto) return; aberto = true;
      origemFoco = origem || doc.activeElement;
      var fonte = origem && origem.closest("[data-colchete]") ? origem.closest("[data-colchete]") : origem;
      origemRect = fonte && fonte.getBoundingClientRect ? fonte.getBoundingClientRect() : null;
      modal.hidden = false; html.classList.add("co-travado");
      if (w.NA_lenis) w.NA_lenis.stop();
      requestAnimationFrame(function () { modal.classList.add("aberto"); });
      var F = caixa.getBoundingClientRect();
      if (comGsap && origemRect && origemRect.width) {
        var S = origemRect, ins = function (r) { return "inset(" + Math.max(0, r.top - F.top) + "px " + Math.max(0, F.right - r.right) + "px " + Math.max(0, F.bottom - r.bottom) + "px " + Math.max(0, r.left - F.left) + "px round 18px)"; };
        var m0 = rectMoldura(S), m1 = rectMoldura(F);
        gsap.killTweensOf([caixa, moldura]);
        gsap.set(moldura, { opacity: 1, x: m0.left, y: m0.top, width: m0.width, height: m0.height });
        gsap.to(moldura, { x: m1.left, y: m1.top, width: m1.width, height: m1.height, duration: 0.75, ease: "power4.inOut" });
        gsap.fromTo(caixa, { clipPath: ins(S), opacity: 0.6 }, { clipPath: "inset(0px 0px 0px 0px round 18px)", opacity: 1, duration: 0.75, ease: "power4.inOut", clearProps: "clipPath" });
        gsap.fromTo($$(".co-form__topo > *, .co-form__campos > *", caixa), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.035, ease: "power3.out", delay: 0.4, clearProps: "opacity,transform" });
      } else gsap && gsap.set && gsap.set(moldura, { opacity: 0 });
      setTimeout(function () { var f = $("#c-nome", caixa); if (f && $("[data-campos]", caixa).hidden !== true) f.focus({ preventScroll: true }); }, comGsap ? 650 : 50);
      track("form_open", { form_name: "corretoras", cta_position: posicao || "" });
    }
    function fechar() {
      if (!aberto) return; aberto = false;
      var fim = function () { modal.hidden = true; modal.classList.remove("aberto"); html.classList.remove("co-travado"); if (w.NA_lenis) w.NA_lenis.start(); if (origemFoco && origemFoco.focus) origemFoco.focus({ preventScroll: true }); };
      modal.classList.remove("aberto");
      if (comGsap) {
        var F = caixa.getBoundingClientRect(), m1 = rectMoldura(F);
        gsap.to(caixa, { opacity: 0, scale: 0.97, duration: 0.3, ease: "power2.in", clearProps: "transform" });
        gsap.to(moldura, { x: m1.left + m1.width * 0.1, width: m1.width * 0.8, opacity: 0, duration: 0.35, ease: "power2.in", onComplete: function () { gsap.set(caixa, { opacity: 1 }); fim(); } });
      } else fim();
    }
    // a caixa muda de tamanho (tela de sucesso, giro do celular): a moldura acompanha
    function ajustar() {
      if (!aberto || !comGsap) return;
      var m = rectMoldura(caixa.getBoundingClientRect());
      gsap.to(moldura, { x: m.left, y: m.top, width: m.width, height: m.height, duration: 0.6, ease: "power3.inOut" });
    }
    w.addEventListener("resize", ajustar);
    $$("[data-abrir-form]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); abrir(b, b.getAttribute("data-cta-pos")); }); });
    $$("[data-fechar-form]", modal).forEach(function (b) { b.addEventListener("click", fechar); });
    modal.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); fechar(); return; }
      if (e.key !== "Tab") return;
      var f = focaveis(); if (!f.length) return;
      var primeiro = f[0], ultimo = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && doc.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    });
    // link direto newarrays.com/corretoras/#formulario abre o pop-up
    if (location.hash === "#formulario") setTimeout(function () { abrir(null, "link"); }, 600);
    return { abrir: abrir, fechar: fechar, ajustar: ajustar };
  })();

  /* ---------- vídeo ----------
     Enquanto está na tela, toca sem som (prévia em loop). O botão "Assistir com som"
     volta ao início com som; um toque no vídeo pausa e continua. Saindo da tela, pausa. */
  w.NA_video = (function () {
    var caixa = $("[data-celular]"); if (!caixa) return null;
    var v = $("video", caixa), bts = $$("[data-play], [data-play-txt]"), barra = $("[data-video-barra]", caixa), txt = $(".co-celular__play-txt", caixa);
    var comSom = false, visivel = false, contou = false;
    function tocar() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    function naTela(on) {
      if (on === visivel) return; visivel = on;
      if (on) { if (v.preload !== "auto") v.preload = "auto"; if (!comSom && !reduzido) { v.muted = true; v.loop = true; tocar(); } }
      else if (!v.paused) v.pause();
    }
    function comSomDoInicio() {
      if (w.NA_irVideo) w.NA_irVideo();
      comSom = true; caixa.classList.add("com-som");
      v.muted = false; v.loop = false; try { v.currentTime = 0; } catch (e) {} tocar();
      if (!contou) { contou = true; track("video_play", { video_name: "corretoras_1min" }); }
    }
    bts.forEach(function (b) { b.addEventListener("click", function () { if (!comSom) comSomDoInicio(); else if (v.paused) tocar(); else v.pause(); }); });
    v.addEventListener("click", function () { if (!comSom) comSomDoInicio(); else if (v.paused) tocar(); else v.pause(); });
    v.addEventListener("play", function () { caixa.classList.toggle("tocando", comSom); });
    v.addEventListener("pause", function () { caixa.classList.remove("tocando"); if (comSom && txt) txt.textContent = "Continuar"; });
    v.addEventListener("timeupdate", function () { if (barra && v.duration) barra.style.transform = "scaleX(" + (v.currentTime / v.duration).toFixed(4) + ")"; });
    v.addEventListener("ended", function () {
      track("video_complete", { video_name: "corretoras_1min" });
      comSom = false; caixa.classList.remove("com-som", "tocando"); if (txt) txt.textContent = "Assistir de novo";
      v.muted = true; v.loop = true; if (visivel) tocar();
    });
    // sem cena presa: a prévia toca quando o celular aparece na tela
    if (!html.classList.contains("co-pin") && "IntersectionObserver" in w) new IntersectionObserver(function (es) { naTela(es[0].isIntersecting); }, { threshold: 0.4 }).observe(caixa);
    return { naTela: naTela };
  })();

  /* =========================================================
     FORMULÁRIO (validação e envio para api/lead.php, mesma planilha do site)
     ========================================================= */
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
      return { nome: form.nome.value.trim().replace(/\s+/g, " "), telefone: form.telefone.value.trim(), email: form.email.value.trim().toLowerCase(),
        corretora: form.corretora.value.trim().replace(/\s+/g, " "), segmento: radio("segmento"), time: radio("time"), consentimento: form.consentimento.checked, isca: form.site.value };
    }
    function erro(campo, msg) {
      var el = $("#c-" + campo + "-erro"); if (el) el.textContent = msg || "";
      var alvo = campo === "segmento" || campo === "time" ? form.querySelector('input[name="' + campo + '"]').closest("fieldset") : campo === "consent" ? form.consentimento : form.querySelector("#c-" + campo);
      if (alvo) { if (msg) alvo.setAttribute("aria-invalid", "true"); else alvo.removeAttribute("aria-invalid"); }
      return !msg;
    }
    var regras = {
      nome: function (v) { return VAL ? VAL.nome(v.nome).msg : (v.nome.split(" ").length < 2 ? "Informe nome e sobrenome." : ""); },
      tel: function (v) { return VAL ? VAL.telefone(v.telefone).msg : (v.telefone.replace(/\D/g, "").length < 10 ? "Inclua o DDD e o número completo." : ""); },
      email: function (v) {
        if (!VAL) return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v.email) ? "" : "Confira o e-mail.";
        var r = VAL.email(v.email); if (sugestao) { sugestao.hidden = !r.sugestao; if (r.sugestao) sugBt.textContent = r.sugestao; } return r.msg || "";
      },
      corretora: function (v) { return v.corretora.length < 2 ? "Informe o nome da corretora." : ""; },
      segmento: function (v) { return v.segmento ? "" : "Escolha o que você vende."; },
      time: function (v) { return v.time ? "" : "Escolha o tamanho do time."; },
      consent: function (v) { return v.consentimento ? "" : "Precisamos da sua autorização para entrar em contato."; }
    };
    function validar(soEste) {
      var v = valores(), tudoOk = true, primeiro = null;
      Object.keys(regras).forEach(function (c) { if (soEste && soEste !== c) return; var m = regras[c](v); if (!erro(c, m)) { tudoOk = false; if (!primeiro) primeiro = c; } });
      return { ok: tudoOk, primeiro: primeiro, v: v };
    }
    [["nome", "nome"], ["tel", "telefone"], ["email", "email"], ["corretora", "corretora"]].forEach(function (par) {
      var input = form[par[1]];
      input.addEventListener("blur", function () { if (input.value.trim()) validar(par[0]); });
      input.addEventListener("input", function () { if (input.getAttribute("aria-invalid")) validar(par[0]); });
    });
    $$('input[type="radio"]', form).forEach(function (r) { r.addEventListener("change", function () { validar(r.name); }); });
    form.consentimento.addEventListener("change", function () { validar("consent"); });
    if (sugBt) sugBt.addEventListener("click", function () { form.email.value = sugBt.textContent; sugestao.hidden = true; validar("email"); form.email.focus(); });
    form.telefone.addEventListener("input", function () {
      var v = form.telefone.value; if (v.charAt(0) === "+") return;
      var d = v.replace(/\D/g, "").slice(0, 11);
      var f = d.length > 10 ? "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7) : d.length > 6 ? "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6) : d.length > 2 ? "(" + d.slice(0, 2) + ") " + d.slice(2) : d;
      if (f !== v) form.telefone.value = f;
    });
    form.addEventListener("focusin", function () { if (!comecou) { comecou = true; track("form_start", { form_name: "corretoras" }); } });
    function linkWhatsApp(v) {
      var linhas = ["Olá, vim pela página de corretoras da New Arrays e quero vender com previsibilidade."];
      if (v.nome) linhas.push("Nome: " + v.nome); if (v.corretora) linhas.push("Corretora: " + v.corretora);
      if (v.segmento) linhas.push("Vendo: " + ROT.segmento[v.segmento]); if (v.time) linhas.push("Time de vendas: " + ROT.time[v.time]);
      return "https://wa.me/" + WA + "?text=" + encodeURIComponent(linhas.join("\n"));
    }
    function mostrarAviso(msg, v) {
      aviso.innerHTML = ""; aviso.appendChild(doc.createTextNode(msg + " "));
      var a = doc.createElement("a"); a.href = linkWhatsApp(v); a.target = "_blank"; a.rel = "noopener"; a.setAttribute("data-wa-pos", "form_falha"); a.textContent = "Enviar pelo WhatsApp";
      aviso.appendChild(a); aviso.hidden = false;
    }
    function sucesso(v) {
      campos.hidden = true; ok.hidden = false; $(".co-form__topo", form).hidden = true;
      var pn = $("[data-primeiro-nome]", ok); if (pn) pn.textContent = v.nome.split(" ")[0];
      var a = $("a", ok); if (a) a.href = linkWhatsApp(v);
      ok.focus({ preventScroll: true });
      Modal.ajustar();
      if (comGsap) gsap.fromTo(ok.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "power3.out" });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault(); if (enviando) return; aviso.hidden = true;
      var res = validar();
      if (!res.ok) {
        var alvo = res.primeiro === "segmento" || res.primeiro === "time" ? form.querySelector('input[name="' + res.primeiro + '"]') : res.primeiro === "consent" ? form.consentimento : form.querySelector("#c-" + res.primeiro);
        if (alvo) alvo.focus(); Modal.ajustar(); track("form_error", { form_name: "corretoras", campo: res.primeiro }); return;
      }
      var v = res.v;
      if (v.isca) { sucesso(v); return; }
      id = id || uuid();
      var tel = VAL ? VAL.telefone(v.telefone) : {};
      var payload = {
        form_name: "corretoras", formulario: "corretoras", submission_id: id, submitted_at: new Date().toISOString(),
        corretora: { nome: v.corretora, segmento: { valor: v.segmento, rotulo: ROT.segmento[v.segmento] }, time: { valor: v.time, rotulo: ROT.time[v.time] } },
        contato: { nome: v.nome, telefone: v.telefone, telefone_e164: tel.e164 || "", email: v.email },
        consentimento: { aceito: true, texto: "Autorizo a New Arrays a falar comigo sobre esta solicitação.", politica: location.origin + "/politica-de-privacidade/" },
        origem: { page_path: location.pathname, page_url: location.origin + location.pathname, landing_page: origem.landing_page || "", referrer: origem.referrer || "",
          utm_source: origem.utm_source || "", utm_medium: origem.utm_medium || "", utm_campaign: origem.utm_campaign || "", utm_term: origem.utm_term || "", utm_content: origem.utm_content || "", gclid: origem.gclid || "", fbclid: origem.fbclid || "" }
      };
      enviando = true; bt.disabled = true; bt.setAttribute("aria-busy", "true");
      var ctrl = w.AbortController ? new AbortController() : null, limite = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
      fetch(CFG.leadEndpoint || "../api/lead.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); })
        .then(function (r2) {
          if (r2.status === 200 && r2.j && r2.j.ok === true) { track("generate_lead", { form_name: "corretoras", service: ROT.segmento[v.segmento], team_size: v.time, lead_source: origem.utm_source || "direto" }); sucesso(v); return; }
          if (r2.status === 422 && r2.j && r2.j.erros) {
            var mapa = { nome: "nome", telefone: "tel", email: "email", corretora: "corretora", segmento: "segmento", time: "time", consentimento: "consent" };
            Object.keys(r2.j.erros).forEach(function (k) { if (mapa[k]) erro(mapa[k], r2.j.erros[k]); });
            if (r2.j.erros.geral) mostrarAviso(r2.j.erros.geral, v); return;
          }
          mostrarAviso(r2.status === 429 ? "Muitas tentativas seguidas. Espere alguns minutos ou envie pelo WhatsApp."
            : r2.status === 500 ? "O envio online ainda está sendo configurado. Envie pelo WhatsApp com um toque, já com seus dados:"
            : "Nosso sistema teve uma instabilidade. Tente de novo ou envie pelo WhatsApp:", v);
          track("form_error", { form_name: "corretoras", campo: "servidor_" + r2.status });
        })
        .catch(function () { mostrarAviso(navigator.onLine === false ? "Parece que você está sem internet. Verifique a conexão e tente de novo, ou envie pelo WhatsApp:" : "Não conseguimos conectar ao servidor. Tente de novo ou envie pelo WhatsApp:", v); track("form_error", { form_name: "corretoras", campo: "rede" }); })
        .then(function () { clearTimeout(limite); enviando = false; bt.disabled = false; bt.removeAttribute("aria-busy"); });
    });
  })();

  /* ---------- cliques de contato ---------- */
  doc.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a, button"); if (!a) return;
    if (a.hasAttribute("data-wa-pos")) track("contact_whatsapp", { cta_position: a.getAttribute("data-wa-pos"), destination: "whatsapp" });
    else if (a.hasAttribute("data-ig-pos")) track("click_instagram", { cta_position: a.getAttribute("data-ig-pos") });
  });
})();
