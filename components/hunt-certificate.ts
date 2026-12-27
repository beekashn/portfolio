import { profile } from "@/lib/site-data";

export async function drawCertificate(ctx: CanvasRenderingContext2D, { handle, date, xp }: {
  handle: string;
  date: string;
  xp: number;
}) {
  await document.fonts.ready;
  const sans = getComputedStyle(document.body).getPropertyValue("--font-body") || "sans-serif";
  const serif = "Georgia, serif";
  const ink = "#163831", gold = "#9d7733", brass = "#bda369";
  const turn = Math.PI * 2;
  const { width, height } = ctx.canvas;
  const scale = width / 1200;
  console.assert(height === 810 * scale, "Certificate canvas must match the 1200 × 810 artwork");
  ctx.save();
  ctx.scale(scale, scale);
  ctx.textAlign = "center";

  function text(value: string, x: number, y: number, font: string, maxWidth = 1160, spacing = 0, color = ink) {
    ctx.font = font;
    ctx.letterSpacing = spacing + "px";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, maxWidth);
  }

  function stroke(path: string, color: string, weight: number) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke(new Path2D(path));
  }

  function star(x: number, y: number, radius: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.fillStyle = color;
    ctx.fill(new Path2D("M0 -1 Q.06 -.06 1 0 Q.06 .06 0 1 Q-.06 .06 -1 0 Q-.06 -.06 0 -1"));
    ctx.restore();
  }

  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0, 0, 1200, 810);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(26, 26, 1148, 758);
  ctx.lineWidth = .75;
  ctx.strokeRect(33, 33, 1134, 744);
  const corner = new Path2D();
  for (let i = 0; i < 14; i++) {
    corner.moveTo(0, 128 + i * 4);
    corner.bezierCurveTo(16 + i * 3, 82, 98 - i * 4, 22, 27, 27);
    corner.bezierCurveTo(22, 98 - i * 4, 82, 16 + i * 3, 128 + i * 4, 0);
  }
  ctx.lineWidth = .65;
  ctx.strokeStyle = brass;
  for (const x of [1, -1]) {
    for (const y of [1, -1]) {
      ctx.save();
      ctx.translate(x === 1 ? 33 : 1167, y === 1 ? 33 : 777);
      ctx.scale(x, y);
      ctx.stroke(corner);
      star(29, 29, 12, gold);
      ctx.restore();
    }
  }

  // Offset the waves slightly on each pass to engrave a faint watermark.
  ctx.strokeStyle = "#baa86525";
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    for (let j = 0; j <= 480; j++) {
      const angle = j * turn / 480;
      const radius = 257 + Math.cos(angle * 16 + i * .062) * 24 + i * .8;
      ctx.lineTo(600 + 1.45 * radius * Math.cos(angle), 403 + radius * Math.sin(angle));
    }
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(600, 123);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(0, 4);
    ctx.scale(side, 1);
    stroke("M28 29 C53 15 54 -6 47 -34", gold, 1.6);
    ctx.fillStyle = gold;
    for (let i = 0; i < 7; i++) {
      const x = 31 + 19 * Math.sin(i * 1.9 / 6), y = 27 - 55 * i / 6;
      ctx.beginPath();
      ctx.ellipse(x + 5, y - 3, 8, 2.8, -.8, 0, turn);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x - 4, y - 6, 7, 2.4, 1.2, 0, turn);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.lineCap = "round";
  stroke("M0 -16 V-23 M-31 -2 V7 M31 -2 V7", ink, 3);
  ctx.beginPath();
  ctx.roundRect(-27, -16, 54, 36, 15);
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(0, -25, 3.4, 0, turn);
  ctx.fill();
  stroke("M-11 -4 V2 M11 -4 V2", ink, 4);
  stroke("M-4.2 4.7 Q0 9.4 4.2 4.7", ink, 2.7);
  star(0, -50, 7, gold);
  ctx.restore();

  text("Operation Lost Ping", 600, 202, `600 25px ${sans}`, 600, 3.5);
  text("Certificate of Completion", 600, 300, `79px ${serif}`, 1000, -2.8);
  text("Presented to", 600, 361, `italic 25px ${serif}`, 500, 0, "#846122");
  text(handle, 600, 442, `italic 71px ${serif}`, 875, -2);
  stroke("M341 470 H859 M180 680 H424 M776 680 H1020", brass, 1);
  text("For solving all eight missions, restoring Ping’s memories", 600, 520, `26px ${sans}`);
  text("and bringing him safely home.", 600, 556, `26px ${sans}`);
  text(date, 302, 660, `25px ${serif}`, 254);
  text("Date of completion", 302, 714, `19px ${sans}`);
  text(profile.name, 898, 661, `italic 33px "Segoe Script", "Snell Roundhand", ${serif}`, 245);
  text("Creator, Operation Lost Ping", 898, 714, `19px ${sans}`);

  ctx.translate(600, 668);
  const foil = ctx.createLinearGradient(-80, -35, 80, 55);
  ["#936017", "#f3d38a", "#c6923a", "#ffdf90", "#8f5916"].forEach((color, i) => foil.addColorStop(i / 4, color));
  ctx.fillStyle = foil;
  ctx.strokeStyle = gold;
  ctx.beginPath();
  for (let i = 0; i < 128; i++) {
    const radius = i % 2 ? 76 : 81;
    ctx.lineTo(radius * Math.cos(turn * i / 128), radius * Math.sin(turn * i / 128));
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (const [radius, color, thickness] of [[70, "#fce3a5", 1.6], [64, "#73511a", 1.2]] as const) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, turn);
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const angle = turn * i / 8;
    star(55 * Math.sin(angle), 55 * Math.cos(angle), 4, "#5a4015");
  }
  text("VIII", 0, 3, `600 34px ${serif}`, 90, 0, "#372c18");
  text(`${xp.toLocaleString("en-US")} XP`, 0, 24, `700 13px ${sans}`, 86, 0, "#372c18");
  ctx.restore();

  // A fixed seed keeps the paper grain identical across downloads.
  const print = ctx.getImageData(0, 0, width, height);
  let seed = 8;
  for (let i = 0; i < print.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = (seed / 2 ** 32 - .5) * 9;
    print.data[i] += grain;
    print.data[i + 1] += grain;
    print.data[i + 2] += grain;
  }
  ctx.putImageData(print, 0, 0);
}
