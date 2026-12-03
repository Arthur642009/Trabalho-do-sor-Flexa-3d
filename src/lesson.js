/* Aula de C# em slides, exibida no monitor do professor e espelhada na projeção. */
import * as THREE from "three";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const KW = "#569cd6";
const TY = "#4ec9b0";
const FN = "#dcdcaa";
const ST = "#ce9178";
const NU = "#b5cea8";
const DF = "#d4d4d4";

const L = (...parts) => parts;

const SLIDES = [
  {
    title: "Variáveis",
    bullets: [
      ["Variáveis", "caixas que guardam valores"],
      ["int · double", "números inteiros e decimais"],
      ["string · bool", "textos e verdadeiro/falso"],
      ["Sempre declarar", "informe o tipo antes do nome"],
    ],
    code: [
      L([["using", KW], [" System;", DF]]),
      L(),
      L([["class", KW], [" Programa", TY]]),
      L([["{", DF]]),
      L([["    static", KW], [" ", DF], ["void", KW], [" Main()", FN]]),
      L([["    {", DF]]),
      L([["        int", KW], [" idade = ", DF], ["17", NU], [";", DF]]),
      L([["        double", KW], [" nota = ", DF], ["8.5", NU], [";", DF]]),
      L([["        string", KW], [" nome = ", DF], ['"Ana"', ST], [";", DF]]),
      L([["        bool", KW], [" aprovado = ", DF], ["true", KW], [";", DF]]),
      L([["        Console", TY], [".WriteLine", FN], ["(nome);", DF]]),
      L([["    }", DF]]),
      L([["}", DF]]),
    ],
  },
  {
    title: "Condicionais if / else",
    bullets: [
      ["if / else", "um caminho para cada caso"],
      ["Comparações", "==, !=, >, <, >=, <="],
      ["Condições compostas", "&& (e) · || (ou)"],
      ["Blocos { }", "agrupam as instruções"],
    ],
    code: [
      L([["double", KW], [" nota = ", DF], ["8.5", NU], [";", DF]]),
      L(),
      L([["if", KW], [" (nota >= ", DF], ["6", NU], [")", DF]]),
      L([["{", DF]]),
      L([["    Console", TY], [".WriteLine", FN], ["(", DF], ['"Aprovado!"', ST], [");", DF]]),
      L([["}", DF]]),
      L([["else", KW]]),
      L([["{", DF]]),
      L([["    Console", TY], [".WriteLine", FN], ["(", DF], ['"Recuperação"', ST], [");", DF]]),
      L([["}", DF]]),
    ],
  },
  {
    title: "Laços de repetição",
    bullets: [
      ["while", "repete enquanto for verdade"],
      ["for", "repete um número de vezes"],
      ["foreach", "percorre listas e coleções"],
      ["Cuidado", "sempre altere a condição"],
    ],
    code: [
      L([["int", KW], [" contador = ", DF], ["0", NU], [";", DF]]),
      L(),
      L([["while", KW], [" (contador < ", DF], ["5", NU], [")", DF]]),
      L([["{", DF]]),
      L([["    Console", TY], [".WriteLine", FN], ["(", DF], ['"Olá!"', ST], [");", DF]]),
      L([["    contador++;", DF]]),
      L([["}", DF]]),
      L(),
      L([["for", KW], [" (", DF], ["int", KW], [" i = ", DF], ["0", NU], ["; i < ", DF], ["3", NU], ["; i++)", DF]]),
      L([["{", DF]]),
      L([["    Console", TY], [".WriteLine", FN], ["(i);", DF]]),
      L([["}", DF]]),
    ],
  },
];

function drawSlide(ctx, index) {
  const W = 1280;
  const H = 720;
  const slide = SLIDES[index];

  ctx.fillStyle = "#f2f3f5";
  ctx.fillRect(0, 0, W, H);

  // SENAI header band
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(0, 0, W, 74);
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 30px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("SENAI · Automação Industrial", 48, 38);
  ctx.textAlign = "right";
  ctx.font = "600 26px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("Programação em C#", W - 48, 38);
  ctx.textAlign = "left";

  // slide title
  ctx.fillStyle = "#20242b";
  ctx.font = "800 48px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(slide.title, 48, 152);
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(48, 196, 96, 8);

  // bullets
  let by = 268;
  for (const [head, sub] of slide.bullets) {
    ctx.fillStyle = "#c8102e";
    ctx.beginPath();
    ctx.arc(62, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#20242b";
    ctx.font = "700 30px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(head, 88, by + 1);
    ctx.fillStyle = "#5b6470";
    ctx.font = "400 24px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(sub, 88, by + 38);
    by += 92;
  }

  // code editor card
  const cx = 648;
  const cy = 206;
  const cw = 584;
  const ch = 452;
  ctx.fillStyle = "#1e1e2a";
  roundRect(ctx, cx, cy, cw, ch, 16);
  ctx.fill();
  ctx.fillStyle = "#2b2b3a";
  roundRect(ctx, cx, cy, cw, 48, 16);
  ctx.fill();
  ctx.fillRect(cx, cy + 32, cw, 16);
  ctx.fillStyle = "#aab2c8";
  ctx.font = "600 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("Programa.cs", cx + 26, cy + 25);

  let ly = cy + 78;
  ctx.font = "600 20px Consolas, 'Courier New', monospace";
  for (const line of slide.code) {
    let lx = cx + 30;
    for (const part of line) {
      for (const [text, color] of part) {
        ctx.fillStyle = color;
        ctx.fillText(text, lx, ly);
        lx += ctx.measureText(text).width;
      }
    }
    ly += 26;
  }

  // footer
  ctx.fillStyle = "#8a929d";
  ctx.font = "500 21px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("Material de apoio — Aula 03", 48, 668);
  ctx.textAlign = "center";
  ctx.fillText(`${index + 1} / ${SLIDES.length}`, W / 2, 668);
  ctx.textAlign = "right";
  ctx.fillText("SENAI Caxias do Sul", W - 48, 668);
  ctx.textAlign = "left";
}

export function createLessonDeck() {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  let index = 0;
  function draw() {
    drawSlide(ctx, index);
    texture.needsUpdate = true;
  }
  function goTo(i) {
    index = ((i % SLIDES.length) + SLIDES.length) % SLIDES.length;
    draw();
  }
  function advance() {
    goTo(index + 1);
  }

  draw();

  return {
    texture,
    count: SLIDES.length,
    advance,
    goTo,
    get index() {
      return index;
    },
  };
}
