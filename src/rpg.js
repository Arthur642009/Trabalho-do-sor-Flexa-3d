/* RPG do Código — A Vila dos Bugs.
   Arcade RPG that opens from the teacher PC: Ada Byte fights code monsters,
   and every blow has to be programmed in C# (a small sandboxed subset). */

import * as THREE from "three";

const STORE_KEY = "senai.rpg.v1";
const RUN_TIMEOUT_MS = 2600;

const HERO = { nome: "Ada Byte", vidaMax: 100, ataque: 4 };

const ENEMIES = [
  {
    id: "bugzord",
    nome: "Bugzord",
    kind: "bug",
    tipo: "Bug",
    nivel: 1,
    vidaMax: 24,
    ataque: 8,
    brief:
      "Um bug gigante corrompe a Vila dos Bugs. Cada Golpe de Compilação de Ada tira 4 de vida, mas o monstro se recompõe se ela parar no meio do caminho.",
    goals: [
      "Repetir heroi.Atacar(monstro) com um laço while.",
      "Condição do laço: monstro.Vida > 0.",
      "Zerar a vida do Bugzord (24).",
    ],
    mustUse: { re: /\bwhile\s*\(/i, msg: "O Bugzord exige um laço while com monstro.Vida > 0." },
    dica: "while (monstro.Vida > 0)\n{\n    heroi.Atacar(monstro);\n}",
    starter:
      "// Missão 1 — Bugzord (C#)\n" +
      "// Ada tira 4 de vida por golpe. O Bugzord tem 24.\n" +
      "// TODO: repita o ataque com while até monstro.Vida chegar a 0.\n\n" +
      "heroi.Atacar(monstro);\n",
  },
  {
    id: "espectro",
    nome: "Espectro do Loop",
    kind: "ghost",
    tipo: "Fantasma",
    nivel: 2,
    vidaMax: 30,
    ataque: 9,
    brief:
      "O Espectro do Loop se alimenta de repetições infinitas. Ada calculou: 8 golpes de 4 de dano eliminam o fantasma. Programe um for que conte os golpes.",
    goals: [
      "Usar um laço for com contador.",
      "Repetir 8 vezes heroi.Atacar(monstro).",
      "Zerar a vida do Espectro (30).",
    ],
    mustUse: { re: /\bfor\s*\(/i, msg: "Este inimigo exige um laço for. Ex.: for (int i = 0; i < 8; i++)" },
    dica: "for (int i = 0; i < 8; i++)\n{\n    heroi.Atacar(monstro);\n}",
    starter:
      "// Missão 2 — Espectro do Loop (C#)\n" +
      "// O Espectro tem 30 de vida: são 8 golpes de 4.\n" +
      "// TODO: troque o 1 pela quantidade de golpes.\n\n" +
      "for (int i = 0; i < 1; i++)\n{\n    heroi.Atacar(monstro);\n}\n",
  },
  {
    id: "nullpointer",
    nome: "NullPointer",
    kind: "void",
    tipo: "Vazio",
    nivel: 3,
    vidaMax: 28,
    ataque: 10,
    brief:
      "NullPointer habita o vazio: golpes comuns atravessam o nada. Revele o monstro com monstro.Revelar() e só então ataque até a vida chegar a 0.",
    goals: [
      "Chamar monstro.Revelar() antes dos ataques.",
      "Atacar em laço while até monstro.Vida chegar a 0.",
      "Zerar a vida do NullPointer (28).",
    ],
    mustUse: [
      { re: /Revelar\s*\(/i, msg: "Chame monstro.Revelar(); antes de atacar." },
      { re: /\bwhile\s*\(/i, msg: "Use um laço while para os ataques." },
    ],
    dica: "monstro.Revelar();\nwhile (monstro.Vida > 0)\n{\n    heroi.Atacar(monstro);\n}",
    starter:
      "// Missão 3 — NullPointer (C#)\n" +
      "// Ataques atravessam o vazio enquanto ele está invisível.\n" +
      "// TODO 1: revele o monstro.\n" +
      "// TODO 2: use while para atacar até a vida chegar a 0.\n\n" +
      "while (monstro.Vida > 0)\n{\n    heroi.Atacar(monstro);\n}\n",
  },
  {
    id: "compilador",
    nome: "O Compilador",
    kind: "boss",
    tipo: "Chefe",
    nivel: 4,
    vidaMax: 40,
    ataque: 12,
    shields: [30, 12],
    brief:
      "O chefe da Vila ergue Firewalls quando perde vida. Enquanto monstro.Escudo for true, quebre o escudo com monstro.QuebrarEscudo(); caso contrário, ataque. Tudo dentro do laço while.",
    goals: [
      "Manter o while (monstro.Vida > 0).",
      "Usar if (monstro.Escudo) para quebrar o escudo.",
      "Atacar com heroi.Atacar(monstro) no else.",
    ],
    mustUse: [
      { re: /\bwhile\s*\(/i, msg: "Use um laço while com monstro.Vida > 0." },
      { re: /\bif\s*\(/i, msg: "Use um if para tratar monstro.Escudo." },
    ],
    dica:
      "if (monstro.Escudo)\n{\n    monstro.QuebrarEscudo();\n}\nelse\n{\n    heroi.Atacar(monstro);\n}",
    starter:
      "// Missão final — O Compilador (C#)\n" +
      "// Ele ergue Firewalls: monstro.Escudo fica true.\n" +
      "// TODO: complete o if para lidar com o escudo dentro do while.\n\n" +
      "while (monstro.Vida > 0)\n{\n    heroi.Atacar(monstro);\n}\n",
  },
];

/* ------------------------------------------------------------------ */
/* sandbox                                                             */
/* ------------------------------------------------------------------ */

const WORKER_SOURCE = String.raw`
self.onmessage = function (event) {
  var data = event.data || {};
  var code = String(data.code || "");
  var spec = data.monster || {};
  var heroSpec = data.hero || {};
  var lines = [];
  var partial = "";
  var attacks = 0;

  function fmt(v) {
    if (typeof v === "string") return v;
    if (v === null) return "null";
    if (v === undefined) return "undefined";
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    if (typeof v === "object") {
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    }
    return String(v);
  }
  function log() {
    var parts = [];
    for (var i = 0; i < arguments.length; i++) parts.push(fmt(arguments[i]));
    lines.push(partial + parts.join(" "));
    partial = "";
  }
  function write(v) { partial += fmt(v); }

  var consoleShim = { log: log, info: log, warn: log, error: log, debug: log };
  var cs = { write: write };

  var heroi = {
    Nome: heroSpec.nome || "Ada Byte",
    Tipo: "Programadora",
    Vida: Number(heroSpec.vida),
    VidaMax: Number(heroSpec.vidaMax),
    Ataque: Number(heroSpec.ataque) || 4,
    Atacar: function (alvo) {
      if (!alvo || typeof alvo.Vida !== "number") {
        throw new Error("Atacar(alvo) espera o monstro. Escreva heroi.Atacar(monstro).");
      }
      if (alvo.Vida <= 0) { log(alvo.Nome + " já foi derrotado."); return; }
      if (alvo.Invisivel) {
        log("O golpe de " + heroi.Nome + " atravessou o vazio... " + alvo.Nome + " está invisível (use monstro.Revelar()).");
        return;
      }
      if (alvo.Escudo) {
        log("O Firewall de " + alvo.Nome + " absorveu o golpe! (-0) Quebre com monstro.QuebrarEscudo().");
        return;
      }
      attacks = attacks + 1;
      if (attacks > 200) throw new Error("Mais de 200 golpes! Confira o laço do seu código.");
      alvo.Vida = Math.max(0, alvo.Vida - heroi.Ataque);
      log(heroi.Nome + " atacou com Golpe de Compilação! (-" + heroi.Ataque + ") " + alvo.Nome + ": " + alvo.Vida + "/" + alvo.VidaMax);
      if (typeof alvo.__afterHit === "function") alvo.__afterHit();
      if (alvo.Vida <= 0) log(alvo.Nome + " foi derrotado!");
    }
  };

  var monstro = {
    Nome: spec.nome || "Monstro",
    Vida: Number(spec.vida) || 1,
    VidaMax: Number(spec.vidaMax) || Number(spec.vida) || 1,
    Ataque: Number(spec.ataque) || 8,
    Escudo: false,
    Invisivel: false,
    Revelar: function () { log(monstro.Nome + " não está invisível: Revelar não teve efeito."); },
    QuebrarEscudo: function () { log(monstro.Nome + " não tem escudo ativo: pode atacar."); }
  };

  if (spec.kind === "void") {
    monstro.Invisivel = true;
    monstro.Revelar = function () {
      if (!monstro.Invisivel) { log(monstro.Nome + " já foi revelado."); return; }
      monstro.Invisivel = false;
      log(heroi.Nome + " ativou o Debugger Óptico: " + monstro.Nome + " revelado!");
    };
  }

  if (spec.kind === "boss") {
    var shields = spec.shields || [];
    monstro.__afterHit = function () {
      for (var i = 0; i < shields.length; i++) {
        if (!monstro["__s" + i] && monstro.Vida > 0 && monstro.Vida <= shields[i]) {
          monstro["__s" + i] = true;
          monstro.Escudo = true;
          log(monstro.Nome + " ergueu um Firewall! Quebre com monstro.QuebrarEscudo().");
        }
      }
    };
    monstro.QuebrarEscudo = function () {
      if (!monstro.Escudo) { log(monstro.Nome + " não está com escudo agora: pode atacar."); return; }
      monstro.Escudo = false;
      log("Firewall quebrado! Continue atacando.");
    };
  }

  var error = null;
  try {
    var fn = new Function("console", "__cs", "heroi", "monstro", code);
    fn(consoleShim, cs, heroi, monstro);
    if (partial) lines.push(partial);
  } catch (err) {
    error = err && err.message ? String(err.message) : String(err);
  }

  self.postMessage({
    lines: lines,
    error: error,
    monster: {
      vida: monstro.Vida,
      vidaMax: monstro.VidaMax,
      escudo: monstro.Escudo,
      invisivel: monstro.Invisivel
    },
    heroHp: heroi.Vida,
    attacks: attacks
  });
};
`;

function runInSandbox(payload) {
  return new Promise((resolve) => {
    let worker;
    let url = "";
    try {
      url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
      worker = new Worker(url);
    } catch {
      resolve({ lines: [], error: "Não foi possível iniciar o sandbox de execução." });
      return;
    }
    URL.revokeObjectURL(url);

    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(
      () => finish({ lines: [], error: `Tempo esgotado (${RUN_TIMEOUT_MS / 1000} s): há um laço infinito no código?` }),
      RUN_TIMEOUT_MS
    );
    worker.onmessage = (ev) => finish(ev.data || { lines: [], error: null });
    worker.onerror = (ev) => finish({ lines: [], error: ev.message || "Erro ao executar o código." });
    worker.postMessage(payload);
  });
}

/* ------------------------------------------------------------------ */
/* C# subset -> JS                                                     */
/* ------------------------------------------------------------------ */

function convertCsharpString(body) {
  const tpl = body
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\{\{/g, "\\{")
    .replace(/\}\}/g, "\\}");
  return "`" + tpl.replace(/\{([^{}]+)\}/g, (_, expr) => "${" + expr.trim() + "}") + "`";
}

function csharpToJs(source) {
  let code = source.replace(/\r/g, "");
  code = code.replace(/^\s*using\s+[\w.]+\s*;\s*$/gm, "");
  code = code.replace(/\$"((?:\\.|[^"\\])*)"/g, (_, body) => convertCsharpString(body));
  code = code.replace(/Console\.WriteLine\s*\(/g, "console.log(");
  code = code.replace(/Console\.Write\s*\(/g, "__cs.write(");
  code = code.replace(/\bMath\.Abs\b/g, "Math.abs");
  code = code.replace(/\bMath\.Round\b/g, "Math.round");
  code = code.replace(/\bMath\.Max\b/g, "Math.max");
  code = code.replace(/\bMath\.Min\b/g, "Math.min");
  code = code.replace(
    /\b(int|double|float|decimal|long|string|bool|var|object)\s+([A-Za-z_]\w*)\s*=/g,
    "let $2 ="
  );
  return code;
}

function mustUseList(def) {
  if (!def.mustUse) return [];
  return Array.isArray(def.mustUse) ? def.mustUse : [def.mustUse];
}

/* ------------------------------------------------------------------ */
/* storage                                                             */
/* ------------------------------------------------------------------ */

function readStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return {};
    const code = {};
    if (data.code && typeof data.code === "object") {
      for (const [id, value] of Object.entries(data.code)) {
        if (typeof value === "string") code[id] = value;
      }
    }
    return {
      defeated: Array.isArray(data.defeated)
        ? data.defeated.filter((id) => ENEMIES.some((e) => e.id === id))
        : [],
      code,
    };
  } catch {
    return {};
  }
}

/* ------------------------------------------------------------------ */
/* pixel art                                                           */
/* ------------------------------------------------------------------ */

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawAda(ctx, cx, baseY, s, t, pose = "idle") {
  const cfg = {
    hair: "#2b1d40",
    hairHi: "#4a3670",
    skin: "#f4c9a2",
    skinShade: "#d9a97f",
    hoodie: "#6d3fd4",
    hoodieDark: "#4a2a96",
    hoodieLight: "#8d5cf0",
    pants: "#252a44",
    shoe: "#dfe4f2",
    glass: "#6ef3ff",
    badge: "#ffd166",
  };
  const bob = Math.round(Math.sin(t * 3) * 2) * s * 0.5;
  const y = baseY + bob;
  const P = (gx, gy, gw, gh, color) => px(ctx, cx + gx * s, y + gy * s, gw * s, gh * s, color);

  // shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(cx + 1 * s, baseY + 2, 7.5 * s, 2.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs + shoes
  P(-3.4, -10, 2.6, 8, cfg.pants);
  P(0.8, -10, 2.6, 8, cfg.pants);
  P(-3.8, -2.6, 3.2, 2.6, cfg.shoe);
  P(0.6, -2.6, 3.4, 2.6, cfg.shoe);

  // hoodie body
  P(-4, -22, 8, 12, cfg.hoodie);
  P(-4.6, -23, 9.2, 2.6, cfg.hoodieDark);
  P(-4, -22, 8, 1.6, cfg.hoodieLight);
  P(1.1, -17.5, 1.6, 1.6, cfg.badge);
  P(1.45, -17.15, 0.9, 0.9, "#7a5200");

  // back arm
  P(-5.6, -20.5, 2, 8, cfg.hoodieDark);
  P(-5.6, -13, 2, 2.2, cfg.skin);

  if (pose === "attack") {
    // outstretched casting arm + holographic code wand
    P(3.6, -19.6, 6.4, 2.4, cfg.hoodieLight);
    P(9.6, -20, 2, 2, cfg.skin);
    ctx.shadowColor = cfg.glass;
    ctx.shadowBlur = 14;
    px(ctx, cx + 12 * s, y - 22 * s, 2.6 * s, 2.6 * s, cfg.glass);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#0b1030";
    ctx.font = `700 ${Math.max(8, 2.2 * s)}px Consolas, monospace`;
    ctx.fillText("{", cx + 12.35 * s, y - 19.9 * s);
  } else {
    P(3.9, -20.5, 2, 7, cfg.hoodie);
    P(3.9, -14, 2, 2.2, cfg.skin);
  }

  // head
  P(-3, -29, 6.4, 6.6, cfg.skin);
  P(-3.2, -30.4, 6.8, 3.4, cfg.hair);
  P(-3.2, -30.4, 1.6, 6.4, cfg.hair);
  P(-3.6, -31.2, 4.6, 1.8, cfg.hairHi);
  P(2.9, -28.6, 1.4, 3.6, cfg.hair);

  // glasses + eye
  P(-0.9, -27.1, 3.6, 1.5, cfg.glass);
  P(-0.9, -27.1, 3.6, 0.5, "#174a55");
  P(0.5, -26.8, 1.0, 0.9, "#08343e");
  P(-1.4, -25.6, 1.2, 0.6, cfg.skinShade);
}

function drawMonster(ctx, kind, cx, baseY, s, t, opts = {}) {
  const bob = Math.round(Math.sin(t * 2.4 + 1.3) * 2) * s * 0.5;
  const y = baseY + bob;
  const P = (gx, gy, gw, gh, color) => px(ctx, cx + gx * s, y + gy * s, gw * s, gh * s, color);
  const alpha = opts.alpha ?? 1;

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, 9 * Math.max(1, s * 0.24), 2.4 * Math.max(1, s * 0.24), 0, 0, Math.PI * 2);
  ctx.fill();

  if (kind === "bug") {
    const body = "#6fca4a";
    const dark = "#4d9b2f";
    const light = "#a4e87a";
    P(-7, -20, 14, 18, body);
    P(-8, -16, 2.4, 8, body);
    P(5.6, -16, 2.4, 8, body);
    P(-6.4, -21.5, 12.8, 3, light);
    P(-4, -22.6, 8, 1.6, body);
    P(-8.6, -22, 1.6, 5, dark);
    P(7, -22, 1.6, 5, dark);
    // spots
    P(-4.6, -13, 2.4, 2.4, dark);
    P(2.4, -9.4, 2.2, 2.2, dark);
    P(-1.4, -6.6, 2, 2, dark);
    // eyes (looking left, toward Ada)
    P(-5.6, -17.6, 3.6, 3.2, "#f8fff2");
    P(1.4, -17.6, 3.6, 3.2, "#f8fff2");
    P(-5.2, -16.8, 1.6, 1.8, "#18240f");
    P(1.8, -16.8, 1.6, 1.8, "#18240f");
    // antennae
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(1.5, s * 0.5);
    ctx.beginPath();
    ctx.moveTo(cx - 2.6 * s, y - 22 * s);
    ctx.lineTo(cx - 4.6 * s, y - 27 * s);
    ctx.moveTo(cx + 2.6 * s, y - 22 * s);
    ctx.lineTo(cx + 4.8 * s, y - 27 * s);
    ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(cx - 4.6 * s, y - 27.4 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 4.8 * s, y - 27.4 * s, 1.2 * s, 0, Math.PI * 2);
    ctx.fill();
    // mouth
    P(-2.4, -9.8, 4.8, 0.9, "#2c4517");
  } else if (kind === "ghost") {
    const body = "#9a6bff";
    const light = "#c3a6ff";
    const dark = "#6c3fd6";
    ctx.shadowColor = "rgba(154, 107, 255, 0.7)";
    ctx.shadowBlur = 16;
    P(-6.4, -22, 12.8, 14, body);
    P(-7.2, -18, 1.6, 8, body);
    P(5.6, -18, 1.6, 8, body);
    P(-6.4, -23.6, 12.8, 2.4, light);
    ctx.shadowBlur = 0;
    // ragged tail
    P(-6.4, -8.4, 2.4, 2.6, body);
    P(-2.4, -8.4, 2.6, 3.6, body);
    P(1.8, -8.4, 2.2, 2.4, body);
    P(5, -8.4, 1.6, 3, body);
    // spiral eyes
    for (const ex of [-3.4, 2]) {
      ctx.fillStyle = "#f4ecff";
      ctx.beginPath();
      ctx.arc(cx + (ex + 1) * s, y - 15.6 * s, 2.1 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = Math.max(1.2, s * 0.4);
      ctx.beginPath();
      ctx.arc(cx + (ex + 1) * s, y - 15.6 * s, 1.1 * s, 0.4, Math.PI * 1.8);
      ctx.stroke();
    }
    P(-1.6, -11.6, 3.2, 0.9, dark);
    // floating "i++" glyph
    ctx.fillStyle = light;
    ctx.font = `700 ${Math.max(9, 1.9 * s)}px Consolas, monospace`;
    ctx.fillText("i++", cx + 7.6 * s, y - 12 * s);
  } else if (kind === "void") {
    const invis = opts.invisivel;
    ctx.globalAlpha = alpha * (invis ? 0.22 + 0.12 * Math.sin(t * 5) : 1);
    ctx.shadowColor = "rgba(255, 92, 122, 0.65)";
    ctx.shadowBlur = invis ? 26 : 14;
    ctx.fillStyle = "#120a20";
    ctx.beginPath();
    ctx.arc(cx, y - 13 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // glitches
    P(-7, -19, 3, 1, "#5ee6ff");
    P(4, -12, 3.4, 0.8, "#ff5c7a");
    P(-3, -7, 2.2, 0.7, "#9a6bff");
    // eye
    ctx.fillStyle = "#ff3b30";
    ctx.beginPath();
    ctx.ellipse(cx - 0.6 * s, y - 14 * s, 2.6 * s, 1.5 * s, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe0e0";
    ctx.beginPath();
    ctx.arc(cx - 1.2 * s, y - 14.2 * s, 0.55 * s, 0, Math.PI * 2);
    ctx.fill();
    // orbit ring
    ctx.strokeStyle = "rgba(94, 230, 255, 0.55)";
    ctx.lineWidth = Math.max(1, s * 0.3);
    ctx.beginPath();
    ctx.ellipse(cx, y - 13 * s, 11 * s, 3.4 * s, Math.sin(t * 0.7) * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha;
  } else {
    // boss: O Compilador
    const steel = "#5a6a85";
    const steelDark = "#39465c";
    const steelLight = "#7f90ab";
    P(-5, -28, 10, 6, steel);
    P(-5, -28, 10, 1.4, steelLight);
    P(-4.2, -25.4, 8.4, 1.6, "#0e1420");
    P(-3.2, -25.1, 6.4, 0.9, "#ff3b30");
    // antenna
    P(-0.4, -32, 0.8, 4, steelDark);
    ctx.fillStyle = "#ff5c7a";
    ctx.beginPath();
    ctx.arc(cx, y - 33 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
    // torso
    P(-7.6, -22, 15.2, 14, steel);
    P(-8.6, -22, 2, 6, steelDark);
    P(6.6, -22, 2, 6, steelDark);
    P(-6, -21, 12, 1.6, steelLight);
    // hazard stripes
    P(-7.6, -10.6, 15.2, 1.6, "#ffd166");
    // core
    ctx.shadowColor = "rgba(255, 92, 122, 0.8)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#ff3b30";
    ctx.beginPath();
    ctx.arc(cx, y - 15.4 * s, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffd7d7";
    ctx.beginPath();
    ctx.arc(cx - 0.7 * s, y - 16 * s, 0.9 * s, 0, Math.PI * 2);
    ctx.fill();
    // arms
    P(-9.6, -19, 2.4, 9, steelDark);
    P(7.2, -19, 2.4, 9, steelDark);
    P(-9.8, -11, 2.8, 2.2, steel);
    P(7, -11, 2.8, 2.2, steel);
    // feet
    P(-6.6, -8, 4.4, 3, steelDark);
    P(2.2, -8, 4.4, 3, steelDark);
  }

  if (opts.flash) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha * opts.flash * 0.85;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(cx, y - 14 * s, 10 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  if (opts.escudo) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "rgba(255, 209, 102, 0.85)";
    ctx.lineWidth = Math.max(2, s * 0.8);
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(cx, y - 13 * s, 12 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHpBar(ctx, x, y, w, h, value, max, align) {
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  ctx.fillStyle = "rgba(8, 10, 24, 0.85)";
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(160, 175, 230, 0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const fillW = Math.max(h, w * ratio);
  const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
  if (ratio > 0.45) {
    gradient.addColorStop(0, "#58e07a");
    gradient.addColorStop(1, "#a7f36b");
  } else {
    gradient.addColorStop(0, "#ff5c7a");
    gradient.addColorStop(1, "#ffa05c");
  }
  ctx.fillStyle = gradient;
  ctx.beginPath();
  const fx = align === "right" ? x + w - fillW : x;
  if (ctx.roundRect) {
    ctx.roundRect(fx, y, fillW, h, h / 2);
  } else {
    ctx.rect(fx, y, fillW, h);
  }
  ctx.fill();
}

function drawArena(ctx, w, h, t, o) {
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#070a18");
  sky.addColorStop(0.55, "#101636");
  sky.addColorStop(1, "#1b2148");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // stars (deterministic)
  for (let i = 0; i < 46; i++) {
    const sx = ((i * 137.5) % w) | 0;
    const sy = ((i * 71.3) % (h * 0.55)) | 0;
    const tw = 0.5 + 0.5 * Math.sin(t * 1.6 + i);
    ctx.fillStyle = `rgba(210, 225, 255, ${0.14 + tw * 0.4})`;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // moon
  ctx.shadowColor = "rgba(190, 210, 255, 0.6)";
  ctx.shadowBlur = 30;
  ctx.fillStyle = "#e8ecff";
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.16, h * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#c9d2f2";
  ctx.beginPath();
  ctx.arc(w * 0.812, h * 0.15, h * 0.014, 0, Math.PI * 2);
  ctx.arc(w * 0.836, h * 0.185, h * 0.009, 0, Math.PI * 2);
  ctx.fill();

  // castle silhouette
  ctx.fillStyle = "#0b0f22";
  const baseY = h * 0.6;
  ctx.fillRect(w * 0.08, baseY - h * 0.16, w * 0.2, h * 0.2);
  ctx.fillRect(w * 0.11, baseY - h * 0.24, w * 0.035, h * 0.09);
  ctx.fillRect(w * 0.2, baseY - h * 0.21, w * 0.028, h * 0.06);
  ctx.fillRect(w * 0.6, baseY - h * 0.11, w * 0.14, h * 0.15);
  ctx.fillRect(w * 0.64, baseY - h * 0.17, w * 0.02, h * 0.07);
  // lit windows
  ctx.fillStyle = "rgba(255, 209, 102, 0.5)";
  ctx.fillRect(w * 0.13, baseY - h * 0.12, 3, 4);
  ctx.fillRect(w * 0.24, baseY - h * 0.1, 3, 4);
  ctx.fillRect(w * 0.66, baseY - h * 0.06, 3, 4);

  // floating code glyphs
  ctx.fillStyle = "rgba(94, 230, 255, 0.18)";
  ctx.font = `700 ${Math.round(h * 0.05)}px Consolas, monospace`;
  const glyphs = ["{ }", ";", "<>", "#"];
  for (let i = 0; i < 4; i++) {
    const gx = w * (0.18 + i * 0.2) + Math.sin(t * 0.8 + i * 2) * 10;
    const gy = h * (0.2 + 0.09 * ((i * 3) % 3)) + Math.cos(t * 0.6 + i) * 6;
    ctx.fillText(glyphs[i], gx, gy);
  }

  // ground
  const groundY = h * 0.78;
  ctx.fillStyle = "#141a36";
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = "rgba(94, 230, 255, 0.22)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 12; i++) {
    const gx = (w / 12) * i;
    ctx.beginPath();
    ctx.moveTo(gx, groundY);
    ctx.lineTo(w / 2 + (gx - w / 2) * 1.6, h);
    ctx.stroke();
  }
  for (let i = 1; i <= 3; i++) {
    const gy = groundY + ((h - groundY) / 3) * i;
    ctx.globalAlpha = 1 - i * 0.22;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "rgba(94, 230, 255, 0.1)";
  ctx.fillRect(0, groundY - 1, w, 2);

  // sprites
  const s = Math.max(2, Math.round(h / 84));
  const heroX = w * 0.28 + (o.lunge || 0) * 26 * Math.max(0.6, s / 4);
  drawAda(ctx, heroX, groundY + 1, s, t, o.lunge > 0.35 ? "attack" : "idle");
  if (o.enemy) {
    const sink = o.won ? Math.min(1, o.victoryT) * 30 : 0;
    drawMonster(ctx, o.enemy.kind, w * 0.73, groundY + 1 + sink, s, t, {
      alpha: o.won ? Math.max(0, 1 - o.victoryT * 1.4) : 1,
      flash: o.monFlash || 0,
      escudo: o.enemy.escudo,
      invisivel: o.enemy.invisivel,
    });
  }

  // hp bars
  const barW = Math.max(120, w * 0.26);
  const barH = Math.max(10, h * 0.032);
  const pad = Math.max(10, w * 0.02);

  ctx.font = `700 ${Math.max(10, h * 0.038)}px Consolas, monospace`;
  ctx.fillStyle = "#cfd8ff";
  ctx.textAlign = "left";
  ctx.fillText("ADA BYTE", pad, pad + barH - 1);
  drawHpBar(ctx, pad, pad + barH + 6, barW, barH, o.heroHp, o.heroMax, "left");

  ctx.textAlign = "right";
  ctx.fillStyle = "#cfd8ff";
  const enemyName = o.enemy ? o.enemy.nome.toUpperCase() : "???";
  ctx.fillText(enemyName, w - pad, pad + barH - 1);
  drawHpBar(ctx, w - pad - barW, pad + barH + 6, barW, barH, o.enemy ? o.enemy.vida : 0, o.enemy ? o.enemy.vidaMax : 1, "right");
  ctx.textAlign = "left";

  // shield / invisible tags
  if (o.enemy && o.enemy.escudo) {
    ctx.fillStyle = "#ffd166";
    ctx.font = `700 ${Math.max(9, h * 0.03)}px Consolas, monospace`;
    ctx.textAlign = "right";
    ctx.fillText("FIREWALL ATIVO", w - pad, pad + barH * 2 + 26);
    ctx.textAlign = "left";
  }
  if (o.enemy && o.enemy.invisivel) {
    ctx.fillStyle = "rgba(255, 92, 122, 0.9)";
    ctx.font = `700 ${Math.max(9, h * 0.03)}px Consolas, monospace`;
    ctx.textAlign = "right";
    ctx.fillText("INVISÍVEL", w - pad, pad + barH * 2 + (o.enemy.escudo ? 42 : 26));
    ctx.textAlign = "left";
  }

  if (o.won) {
    ctx.fillStyle = `rgba(255, 209, 102, ${Math.min(1, o.victoryT * 2)})`;
    ctx.font = `700 ${Math.max(14, h * 0.055)}px Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.fillText("MONSTRO DERROTADO!", w / 2, h * 0.3);
    ctx.textAlign = "left";
  }
}

/* ------------------------------------------------------------------ */
/* DOM helpers                                                         */
/* ------------------------------------------------------------------ */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const ICON_CLOSE = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6L6 18"/></svg>`;

const JS_KEYWORDS = new Set([
  "let", "const", "if", "else", "for", "while", "return", "function", "new", "true", "false", "null", "typeof", "break", "continue",
]);

function drawCodeScreen(canvas, t, o) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0d1020";
  ctx.fillRect(0, 0, w, h);

  // window chrome
  ctx.fillStyle = "#161a2e";
  ctx.fillRect(0, 0, w, 26);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ["#ff5f57", "#febc2e", "#28c840"][i];
    ctx.beginPath();
    ctx.arc(14 + i * 16, 13, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#9aa4c8";
  ctx.font = "700 13px Consolas, monospace";
  ctx.fillText("golpe.cs", 66, 18);
  ctx.textAlign = "right";
  ctx.fillStyle = "#5ee6ff";
  ctx.fillText("C# · desafio", w - 14, 18);
  ctx.textAlign = "left";

  // gutter
  ctx.fillStyle = "#101425";
  ctx.fillRect(0, 26, 34, h - 26 - 22);
  ctx.fillStyle = "#394064";
  ctx.font = "12px Consolas, monospace";

  const lines = o.lines;
  const lineH = 18;
  const top = 26 + 16;
  const maxLines = Math.floor((h - 26 - 22 - 16) / lineH);
  const count = Math.min(lines.length, maxLines);

  const colorFor = (tok) => {
    if (tok.startsWith("//")) return "#5f7a5a";
    if (/^["`]/.test(tok)) return "#ce9178";
    if (/^\d/.test(tok)) return "#b5cea8";
    if (JS_KEYWORDS.has(tok)) return "#c586c0";
    if (/^[A-Z]/.test(tok)) return "#4ec9b0";
    if (/^[a-z]\w*(?=\()/.test(tok)) return "#dcdcaa";
    return "#c8d0ea";
  };

  for (let i = 0; i < count; i++) {
    const y = top + i * lineH;
    ctx.fillStyle = "#394064";
    ctx.fillText(String(i + 1), 9, y);
    const row = lines[i];
    let x = 44;
    const tokens = row.match(/(\/\/[^\n]*)|("(?:[^"\\]|\\.)*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|([^\s\w])/g) || [""];
    for (const tok of tokens) {
      ctx.fillStyle = colorFor(tok);
      ctx.fillText(tok, x, y);
      x += ctx.measureText(tok).width;
    }
  }

  // blinking cursor on the last visible line
  if (Math.floor(t * 2) % 2 === 0 && count > 0) {
    const y = top + count * lineH;
    ctx.fillStyle = "#5ee6ff";
    ctx.fillRect(44, y - 12, 7, 14);
  }

  // status bar
  ctx.fillStyle = "#143a4a";
  ctx.fillRect(0, h - 22, w, 22);
  ctx.fillStyle = "#9fe8ff";
  ctx.font = "12px Consolas, monospace";
  ctx.fillText(o.status || "sandbox C# · monitor do professor", 12, h - 7);
  ctx.textAlign = "right";
  ctx.fillStyle = "#7fd4ea";
  ctx.fillText(`${lines.length} linhas`, w - 12, h - 7);
  ctx.textAlign = "left";
}

/* ------------------------------------------------------------------ */
/* module                                                              */
/* ------------------------------------------------------------------ */

export function createRpg({ onClose } = {}) {
  const saved = readStore();
  const state = {
    open: false,
    view: "map",
    t: 0,
    hero: { vida: HERO.vidaMax },
    battle: null,
    defeated: new Set(saved.defeated || []),
    code: saved.code || {},
    running: false,
    hintOn: false,
    screenClock: 0,
  };

  /* 3D monitor textures */
  function makeScreen() {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    return { canvas, texture };
  }
  const screenArena = makeScreen();
  const screenCode = makeScreen();

  function saveStore() {
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({ defeated: [...state.defeated], code: state.code })
      );
    } catch {
      /* storage full or blocked: progress stays in memory */
    }
  }

  function unlocked(def) {
    const idx = ENEMIES.findIndex((e) => e.id === def.id);
    return idx === 0 || state.defeated.has(ENEMIES[idx - 1].id) || state.defeated.has(def.id);
  }

  function nextEnemy() {
    return ENEMIES.find((e) => !state.defeated.has(e.id)) || ENEMIES[ENEMIES.length - 1];
  }

  /* ---------------- DOM ---------------- */

  const layer = el("div", "rpg-layer");
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = `
    <div class="rpg-backdrop"></div>
    <div class="rpg-window" role="dialog" aria-modal="true" aria-label="A Vila dos Bugs — RPG do Código">
      <div class="rpg-titlebar">
        <span class="rpg-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="rpg-title">A VILA DOS BUGS <em>RPG do Código · C# · PC do professor</em></span>
        <button type="button" class="rpg-close" title="Fechar (Esc)" aria-label="Fechar RPG">${ICON_CLOSE}</button>
      </div>
      <div class="rpg-body">
        <aside class="rpg-side">
          <div class="rpg-hero-card">
            <canvas class="rpg-hero-art" width="112" height="112"></canvas>
            <span class="rpg-hero-tag">GUARDIÃ DO CÓDIGO</span>
            <h3>${HERO.nome}</h3>
            <p>Programadora nível 1 · linguagem C#</p>
          </div>
          <div class="rpg-stat">
            <div class="rpg-stat-head"><span>Vida</span><b class="rpg-hp-text">100/100</b></div>
            <div class="rpg-bar"><i class="rpg-hp-fill"></i></div>
          </div>
          <div class="rpg-stat-row">
            <div><span>Ataque</span><b>${HERO.ataque}</b></div>
            <div><span>Corrigidos</span><b class="rpg-progress-text">0/${ENEMIES.length}</b></div>
          </div>
          <p class="rpg-side-note">Cada golpe é um programa C#. Derrote os monstros da Vila até encarar O Compilador.</p>
          <div class="rpg-side-lang"><span>C#</span><em>sandbox · .NET</em></div>
        </aside>
        <main class="rpg-main">
          <section class="rpg-view is-active" data-view="map">
            <div class="rpg-map-head">
              <div>
                <h2>Escolha o próximo confronto</h2>
                <p>Ada Byte varre a Vila dos Bugs. Cada monstro só cai com um programa C# correto.</p>
              </div>
              <div class="rpg-map-badge"><span>Feitiços corrigidos</span><b class="rpg-progress-text">0/${ENEMIES.length}</b></div>
            </div>
            <div class="rpg-enemy-grid"></div>
            <p class="rpg-map-note">Errar faz parte: o console mostra a saída do programa e o monstro contra-ataca.</p>
          </section>
          <section class="rpg-view" data-view="battle">
            <div class="rpg-battle-head">
              <h2 class="rpg-battle-title">Batalha</h2>
              <p class="rpg-battle-sub"></p>
            </div>
            <div class="rpg-arena-frame">
              <canvas class="rpg-arena" width="800" height="360"></canvas>
            </div>
            <ol class="rpg-log" aria-live="polite"></ol>
            <div class="rpg-actions">
              <button type="button" class="rpg-btn rpg-btn-primary" data-act="fight">Programar golpe (C#)</button>
              <button type="button" class="rpg-btn" data-act="continue" hidden>Continuar</button>
              <button type="button" class="rpg-btn" data-act="map">Voltar ao mapa</button>
            </div>
          </section>
          <section class="rpg-view" data-view="code">
            <div class="rpg-code-grid">
              <div class="rpg-brief">
                <h4 class="rpg-brief-title">Missão</h4>
                <p class="rpg-brief-text"></p>
                <ul class="rpg-goals"></ul>
                <pre class="rpg-hint" hidden></pre>
                <p class="rpg-brief-foot">O código roda em um sandbox isolado no navegador (C#, subconjunto didático).</p>
              </div>
              <div class="rpg-editor-col">
                <div class="rpg-editor-head"><b>golpe.cs</b><span>C# · executado no sandbox</span></div>
                <textarea class="rpg-code" spellcheck="false" autocomplete="off" autocapitalize="off" wrap="off" aria-label="Editor C#"></textarea>
                <div class="rpg-code-actions">
                  <button type="button" class="rpg-btn rpg-btn-primary" data-act="run">Executar golpe</button>
                  <button type="button" class="rpg-btn" data-act="reset">Restaurar</button>
                  <button type="button" class="rpg-btn" data-act="hint">Dica</button>
                  <button type="button" class="rpg-btn" data-act="cancel">Voltar à batalha</button>
                  <span class="rpg-run-state" data-kind="idle">pronto</span>
                </div>
                <div class="rpg-terminal">
                  <header>CONSOLE · saída do programa</header>
                  <div class="rpg-term-body"></div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  `;

  const heroArt = layer.querySelector(".rpg-hero-art");
  const arenaCanvas = layer.querySelector(".rpg-arena");
  const arenaCtx = arenaCanvas.getContext("2d");
  const enemyGrid = layer.querySelector(".rpg-enemy-grid");
  const battleTitle = layer.querySelector(".rpg-battle-title");
  const battleSub = layer.querySelector(".rpg-battle-sub");
  const logEl = layer.querySelector(".rpg-log");
  const briefText = layer.querySelector(".rpg-brief-text");
  const goalsEl = layer.querySelector(".rpg-goals");
  const hintEl = layer.querySelector(".rpg-hint");
  const editor = layer.querySelector(".rpg-code");
  const termBody = layer.querySelector(".rpg-term-body");
  const runState = layer.querySelector(".rpg-run-state");
  const fightBtn = layer.querySelector('[data-act="fight"]');
  const continueBtn = layer.querySelector('[data-act="continue"]');

  const cards = new Map();
  for (const def of ENEMIES) {
    const card = el("button", "rpg-enemy");
    card.type = "button";
    card.dataset.enemy = def.id;
    const portrait = document.createElement("canvas");
    portrait.width = 96;
    portrait.height = 96;
    const info = el("span", "rpg-enemy-info");
    info.appendChild(el("strong", "", def.nome));
    info.appendChild(el("small", "", `${def.tipo} · Nível ${def.nivel}`));
    info.appendChild(el("em", "rpg-enemy-status", "Disponível"));
    card.append(portrait, info);
    enemyGrid.appendChild(card);
    cards.set(def.id, { card, portrait, info });
  }

  /* static portraits */
  const heroCtx = heroArt.getContext("2d");
  heroCtx.fillStyle = "#101636";
  heroCtx.fillRect(0, 0, 112, 112);
  drawAda(heroCtx, 56, 104, 3.4, 0.4, "idle");
  for (const def of ENEMIES) {
    const { portrait } = cards.get(def.id);
    const ctx = portrait.getContext("2d");
    ctx.fillStyle = "#101636";
    ctx.fillRect(0, 0, 96, 96);
    drawMonster(ctx, def.kind, 48, 88, 2.1, def.nivel * 0.7, {});
  }

  /* ---------------- rendering ---------------- */

  function setView(name) {
    state.view = name;
    layer.querySelectorAll(".rpg-view").forEach((view) => {
      view.classList.toggle("is-active", view.dataset.view === name);
    });
  }

  function renderHero() {
    const ratio = Math.max(0, state.hero.vida / HERO.vidaMax);
    layer.querySelectorAll(".rpg-hp-text").forEach((node) => {
      node.textContent = `${state.hero.vida}/${HERO.vidaMax}`;
    });
    layer.querySelectorAll(".rpg-hp-fill").forEach((node) => {
      node.style.width = `${(ratio * 100).toFixed(1)}%`;
      node.classList.toggle("is-low", ratio <= 0.3);
    });
    layer.querySelectorAll(".rpg-progress-text").forEach((node) => {
      node.textContent = `${state.defeated.size}/${ENEMIES.length}`;
    });
  }

  function renderMap() {
    for (const def of ENEMIES) {
      const { card, info } = cards.get(def.id);
      const status = info.querySelector(".rpg-enemy-status");
      const defeated = state.defeated.has(def.id);
      const open = unlocked(def);
      card.classList.toggle("is-defeated", defeated);
      card.classList.toggle("is-locked", !open && !defeated);
      status.textContent = defeated ? "Derrotado" : open ? "Disponível" : "Bloqueado";
    }
    renderHero();
  }

  function pushLog(kind, text) {
    if (!state.battle) return;
    state.battle.log.push({ kind, text });
    if (state.battle.log.length > 40) state.battle.log.shift();
    if (state.view === "battle") appendLogItem({ kind, text });
  }

  function appendLogItem(entry) {
    const li = el("li", `is-${entry.kind}`, entry.text);
    logEl.appendChild(li);
    while (logEl.children.length > 40) logEl.firstChild.remove();
    logEl.scrollTop = logEl.scrollHeight;
  }

  function renderBattle() {
    const battle = state.battle;
    if (!battle) return;
    const def = battle.def;
    battleTitle.textContent = `Batalha contra ${def.nome}`;
    battleSub.textContent =
      def.kind === "boss"
        ? "Chefe final: trate o Firewall com if/else dentro do laço."
        : `${def.tipo} · ${def.vidaMax} de vida · contra-ataque de ${def.ataque}.`;
    logEl.replaceChildren();
    for (const entry of battle.log) appendLogItem(entry);
    fightBtn.hidden = battle.won;
    continueBtn.hidden = !battle.won;
    renderHero();
  }

  function renderCode() {
    const battle = state.battle;
    if (!battle) return;
    const def = battle.def;
    const stored = state.code[def.id];
    editor.value = typeof stored === "string" ? stored : def.starter;
    briefText.textContent = def.brief;
    goalsEl.replaceChildren();
    for (const goal of def.goals) goalsEl.appendChild(el("li", "", goal));
    hintEl.textContent = def.dica;
    hintEl.hidden = !state.hintOn;
    termBody.replaceChildren();
    appendTerm("sys", `// ${def.nome} aguarda. Vida ${battle.vida}/${def.vidaMax}.`);
    setRunState("idle");
  }

  function appendTerm(kind, text) {
    const row = el("div", `rpg-term-line is-${kind}`, text);
    termBody.appendChild(row);
    while (termBody.children.length > 80) termBody.firstChild.remove();
    termBody.scrollTop = termBody.scrollHeight;
  }

  function setRunState(kind, text) {
    runState.dataset.kind = kind;
    runState.textContent =
      text || (kind === "running" ? "executando…" : kind === "error" ? "erro" : kind === "ok" ? "aceito" : "pronto");
  }

  /* ---------------- battle flow ---------------- */

  function startBattle(id) {
    const def = ENEMIES.find((e) => e.id === id);
    if (!def || !unlocked(def)) return;
    state.hero.vida = HERO.vidaMax;
    state.battle = {
      id,
      def,
      vida: def.vidaMax,
      vidaMax: def.vidaMax,
      escudo: false,
      revelado: def.kind !== "void",
      won: false,
      log: [],
      flash: 0,
      lunge: 0,
      monFlash: 0,
      victoryT: 0,
    };
    pushLog("sys", `${def.nome} bloqueia o caminho! Ada Byte prepara o teclado.`);
    if (def.kind === "void") pushLog("monster", "NullPointer flutua no vazio… algo parece invisível.");
    setView("battle");
    renderBattle();
  }

  function counterattack() {
    const battle = state.battle;
    if (!battle) return;
    const def = battle.def;
    state.hero.vida = Math.max(0, state.hero.vida - def.ataque);
    battle.flash = 0.6;
    pushLog(
      "monster",
      `${def.nome} contra-atacou! (-${def.ataque}) Vida de Ada: ${state.hero.vida}/${HERO.vidaMax}`
    );
    if (state.hero.vida <= 0) {
      pushLog("sys", "Ada foi nocauteada… o Debugger reinicia a batalha.");
      state.hero.vida = HERO.vidaMax;
      battle.vida = def.vidaMax;
      battle.escudo = false;
      battle.revelado = def.kind !== "void";
      pushLog("sys", `${def.nome} recuperou o fôlego. Tente outro programa.`);
    }
    renderHero();
  }

  function winBattle() {
    const battle = state.battle;
    if (!battle) return;
    const def = battle.def;
    battle.won = true;
    battle.victoryT = 0;
    const first = !state.defeated.has(def.id);
    if (first) {
      state.defeated.add(def.id);
      saveStore();
    }
    pushLog(
      "win",
      first
        ? `${def.nome} foi derrotado! Programa aceito pelo compilador da Vila.`
        : `${def.nome} caiu de novo. A Vila agradece a revisão.`
    );
    fightBtn.hidden = true;
    continueBtn.hidden = false;
    renderMap();
  }

  async function runCode() {
    const battle = state.battle;
    if (!battle || state.running) return;
    const def = battle.def;
    const source = editor.value;
    state.code[def.id] = source;
    saveStore();

    for (const req of mustUseList(def)) {
      if (!req.re.test(source)) {
        termBody.replaceChildren();
        appendTerm("error", `Missão incompleta: ${req.msg}`);
        appendTerm("sys", "Nada aconteceu no campo de batalha. Ajuste o código e execute de novo.");
        setRunState("error");
        return;
      }
    }

    state.running = true;
    setRunState("running");
    termBody.replaceChildren();
    appendTerm("sys", "dotnet run golpe.cs — sandbox local");

    const result = await runInSandbox({
      code: csharpToJs(source),
      hero: { nome: HERO.nome, vida: state.hero.vida, vidaMax: HERO.vidaMax, ataque: HERO.ataque },
      monster: {
        nome: def.nome,
        kind: def.kind,
        vida: battle.vida,
        vidaMax: battle.vidaMax,
        ataque: def.ataque,
        shields: def.shields,
      },
    });

    state.running = false;

    if (Array.isArray(result.lines)) {
      for (const line of result.lines) appendTerm("out", line);
    }
    if (result.error) {
      appendTerm("error", result.error);
      setRunState("error");
      counterattack();
      setView("battle");
      renderBattle();
      return;
    }

    if (result.monster) {
      battle.vida = Math.max(0, Math.min(battle.vidaMax, result.monster.vida));
      battle.escudo = !!result.monster.escudo;
      battle.revelado = !result.monster.invisivel;
    }

    battle.lunge = 1;
    battle.monFlash = 0.9;
    if (!result.lines || result.lines.length === 0) {
      appendTerm("sys", "O programa rodou sem imprimir nada. Os golpes valem pelo que acontece no campo.");
    }

    if (battle.vida <= 0) {
      setRunState("ok", "monstro derrotado");
      winBattle();
      setView("battle");
      renderBattle();
    } else {
      appendTerm("sys", `${def.nome} resistiu com ${battle.vida}/${battle.vidaMax} de vida.`);
      setRunState("ok", "executado");
      counterattack();
      setView("battle");
      renderBattle();
    }
  }

  /* ---------------- events ---------------- */

  layer.querySelector(".rpg-close").addEventListener("click", closeByUser);
  layer.querySelector(".rpg-backdrop").addEventListener("click", closeByUser);

  layer.addEventListener("click", (ev) => {
    const card = ev.target.closest(".rpg-enemy");
    if (card) {
      const def = ENEMIES.find((e) => e.id === card.dataset.enemy);
      if (!def) return;
      if (!unlocked(def)) {
        card.classList.remove("is-shake");
        void card.offsetWidth;
        card.classList.add("is-shake");
        return;
      }
      startBattle(def.id);
      return;
    }

    const btn = ev.target.closest("[data-act]");
    if (!btn) return;

    switch (btn.dataset.act) {
      case "run":
        runCode();
        break;
      case "reset":
        if (state.battle) {
          editor.value = state.battle.def.starter;
          state.code[state.battle.id] = editor.value;
          saveStore();
          termBody.replaceChildren();
          setRunState("idle");
        }
        break;
      case "hint":
        state.hintOn = !state.hintOn;
        hintEl.hidden = !state.hintOn;
        break;
      case "cancel":
        if (state.battle) {
          setView("battle");
          renderBattle();
        }
        break;
      case "fight":
        if (state.battle && !state.battle.won) {
          state.hintOn = false;
          renderCode();
          setView("code");
          editor.focus({ preventScroll: true });
        }
        break;
      case "continue":
        setView("map");
        renderMap();
        break;
      case "map":
        setView("map");
        renderMap();
        break;
    }
  });

  let saveTimer = 0;

  editor.addEventListener("input", () => {
    if (!state.battle) return;
    state.code[state.battle.id] = editor.value;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveStore(), 350);
  });

  editor.addEventListener("keydown", (ev) => {
    if (ev.key === "Tab") {
      ev.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.setRangeText("    ", start, end, "end");
      state.code[state.battle?.id] = editor.value;
    } else if (ev.key === "F5" || (ev.ctrlKey && ev.key === "Enter")) {
      ev.preventDefault();
      runCode();
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (!state.open) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      closeByUser();
      return;
    }
    if (ev.key === "F5" || (ev.ctrlKey && ev.key === "Enter")) {
      if (state.view === "code") {
        ev.preventDefault();
        runCode();
      }
    }
  });

  /* ---------------- loop ---------------- */

  function screenTarget() {
    if (state.battle && !state.battle.won) {
      return { def: state.battle.def, vida: state.battle.vida, escudo: state.battle.escudo, invisivel: !state.battle.revelado };
    }
    const def = nextEnemy();
    return { def, vida: def.vidaMax, escudo: false, invisivel: def.kind === "void" };
  }

  let lastScreenLines = "";

  function updateScreens() {
    const target = screenTarget();

    drawArena(screenArena.canvas.getContext("2d"), 640, 360, state.t, {
      heroHp: state.hero.vida,
      heroMax: HERO.vidaMax,
      enemy: {
        nome: target.def.nome,
        kind: target.def.kind,
        vida: target.vida,
        vidaMax: target.def.vidaMax,
        escudo: target.escudo,
        invisivel: target.invisivel,
      },
      lunge: 0,
      won: false,
      victoryT: 0,
    });
    screenArena.texture.needsUpdate = true;

    const def = target.def;
    const code = state.code[def.id] || def.starter;
    const lines = code.replace(/\r/g, "").split("\n").slice(0, 12);
    const key = lines.join("\n");
    if (key !== lastScreenLines) lastScreenLines = key;
    drawCodeScreen(screenCode.canvas, state.t, {
      lines,
      status: state.defeated.has(def.id) ? "vila protegida · aguardando novo desafio" : `alvo: ${def.nome}`,
    });
    screenCode.texture.needsUpdate = true;
  }

  function update(dt) {
    state.t += dt;
    state.screenClock += dt;
    if (state.screenClock >= 0.12) {
      state.screenClock = 0;
      updateScreens();
    }
    if (!state.open) return;

    if (state.battle) {
      state.battle.flash = Math.max(0, state.battle.flash - dt * 2.2);
      state.battle.lunge = Math.max(0, state.battle.lunge - dt * 2.4);
      state.battle.monFlash = Math.max(0, state.battle.monFlash - dt * 2.4);
      if (state.battle.won) state.battle.victoryT += dt;
    }

    if (state.view === "battle" && state.battle) {
      const b = state.battle;
      drawArena(arenaCtx, arenaCanvas.width, arenaCanvas.height, state.t, {
        heroHp: state.hero.vida,
        heroMax: HERO.vidaMax,
        enemy: {
          nome: b.def.nome,
          kind: b.def.kind,
          vida: b.vida,
          vidaMax: b.vidaMax,
          escudo: b.escudo,
          invisivel: !b.revelado,
        },
        lunge: b.lunge,
        won: b.won,
        victoryT: b.victoryT,
        monFlash: b.monFlash,
      });
    }
  }

  /* ---------------- open / close ---------------- */

  function open() {
    if (state.open) return;
    state.open = true;
    layer.classList.add("is-open");
    layer.setAttribute("aria-hidden", "false");
    state.hero.vida = HERO.vidaMax;
    state.hintOn = false;
    setView("map");
    renderMap();
    updateScreens();
    renderHero();
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    layer.classList.remove("is-open");
    layer.setAttribute("aria-hidden", "true");
    editor.blur();
    saveStore();
  }

  function closeByUser() {
    if (!state.open) return;
    close();
    onClose?.();
  }

  function isOpen() {
    return state.open;
  }

  document.getElementById("app").appendChild(layer);
  renderMap();
  updateScreens();

  return {
    open,
    close,
    isOpen,
    update,
    screens: { arena: screenArena.texture, code: screenCode.texture },
  };
}
