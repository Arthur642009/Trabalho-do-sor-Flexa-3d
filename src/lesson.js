/* Aula de C# exibida nos monitores do professor e espelhada na tela de projeção. */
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

export function createLessonTexture() {
  const W = 1280;
  const H = 720;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const KW = "#569cd6";
  const TY = "#4ec9b0";
  const FN = "#dcdcaa";
  const ST = "#ce9178";
  const NU = "#b5cea8";
  const VA = "#9cdcfe";
  const DF = "#d4d4d4";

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

  // title
  ctx.fillStyle = "#20242b";
  ctx.font = "800 52px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("Aula 03 — Laços de repetição", 48, 152);
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(48, 198, 96, 8);

  // agenda
  const bullets = [
    ["Variáveis", "int, double, string e bool"],
    ["Condicionais", "if / else para decisões"],
    ["Laços", "while, for e foreach"],
    ["Prática", "resolva o RPG A Vila dos Bugs"],
  ];
  let by = 268;
  for (const [head, sub] of bullets) {
    ctx.fillStyle = "#c8102e";
    ctx.beginPath();
    ctx.arc(62, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#20242b";
    ctx.font = "700 30px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(head, 88, by + 1);
    ctx.fillStyle = "#5b6470";
    ctx.font = "400 25px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(sub, 88, by + 39);
    by += 94;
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

  const code = [
    [[["using", KW], [" System;", DF]]],
    [],
    [[["class", KW], [" Programa", TY]]],
    [[["{", DF]]],
    [[["    static", KW], [" ", DF], ["void", KW], [" Main()", FN]]],
    [[["    {", DF]]],
    [[["        int", KW], [" contador = ", DF], ["0", NU], [";", DF]]],
    [[["        while", KW], [" (contador < ", DF], ["5", NU], [")", DF]]],
    [[["        {", DF]]],
    [[["            Console", TY], [".WriteLine", FN], ["(", DF], ['"Olá, SENAI!"', ST], [");", DF]]],
    [[["            contador++;", DF]]],
    [[["        }", DF]]],
    [[["    }", DF]]],
    [[["}", DF]]],
  ];
  let ly = cy + 78;
  ctx.font = "600 20px Consolas, 'Courier New', monospace";
  for (const line of code) {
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
  ctx.textAlign = "right";
  ctx.fillText("SENAI Caxias do Sul", W - 48, 668);
  ctx.textAlign = "left";

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}
