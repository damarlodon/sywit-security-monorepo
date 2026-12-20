import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

/** High-resolution matte dark slate-teal industrial cutting-mat floor with drafting grid. */
export function createCuttingMatTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 1024);
  ctx.fillStyle = '#121f21';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle self-healing rubber surface grain
  for (let i = 0; i < 6500; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const alpha = Math.random() * 0.032;
    ctx.fillStyle = `rgba(218,236,228,${alpha.toFixed(3)})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Minor grid (32px)
  ctx.strokeStyle = 'rgba(200, 224, 214, 0.058)';
  ctx.lineWidth = 1;
  for (let p = 0; p <= 1024; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  // Major grid (128px)
  ctx.strokeStyle = 'rgba(200, 224, 214, 0.145)';
  ctx.lineWidth = 1.6;
  for (let p = 0; p <= 1024; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  // Subtle drafting crosshairs + tiny diamond tick marks
  ctx.strokeStyle = 'rgba(229, 169, 60, 0.25)';
  ctx.lineWidth = 1.6;
  for (let x = 128; x < 1024; x += 256) {
    for (let y = 128; y < 1024; y += 256) {
      ctx.beginPath();
      ctx.moveTo(x - 8, y);
      ctx.lineTo(x + 8, y);
      ctx.moveTo(x, y - 8);
      ctx.lineTo(x, y + 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(229, 169, 60, 0.35)';
      ctx.fill();
    }
  }

  return finalizeTexture(c, 6, 5);
}

/** Soft radial contact-shadow / ambient-occlusion floor decal. */
export function createContactShadowTexture(tintRgba = 'rgba(0,0,0,0.55)'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 120);
  grad.addColorStop(0, tintRgba);
  grad.addColorStop(0.55, tintRgba.replace(/[\d.]+\)$/, '0.22)'));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeTexture(c);
}


/** Soft colored radial floor glow under hero pads. */
export function createPadGlowTexture(rgb: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, `rgba(${rgb}, 0.42)`);
  grad.addColorStop(0.45, `rgba(${rgb}, 0.14)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeTexture(c);
}


/** Realistic rack faceplate with Ethernet RJ-45 ports, LED indicators, and micro vent mesh. */
export function createRackFaceplateTexture(accentHex: string, portCount = 8): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 144);
  ctx.fillStyle = '#151e22';
  ctx.fillRect(0, 0, 512, 144);

  // Subtle horizontal brushed-aluminum streaks
  for (let y = 0; y < 144; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, 512, 1);
  }

  // Bezel border
  ctx.strokeStyle = 'rgba(214,232,224,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 136);

  // Left vent mesh
  ctx.fillStyle = '#0a1012';
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      ctx.fillRect(26 + col * 14, 34 + row * 16, 9, 9);
    }
  }

  // Status LED cluster
  const ledColors = ['#2cc27e', accentHex, '#e5a93c', '#2cc27e', '#4da3e8'];
  ledColors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(124 + i * 18, 52, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(118 + i * 18, 66, 12, 3);
  });

  // RJ-45 Ethernet Port Array
  const startX = 230;
  for (let p = 0; p < portCount; p += 1) {
    const px = startX + p * 32;
    ctx.fillStyle = '#0a1012';
    ctx.fillRect(px, 34, 24, 30);
    ctx.strokeStyle = 'rgba(190,210,206,0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, 34, 24, 30);
    // Gold pins inside RJ45
    ctx.fillStyle = '#d4af37';
    for (let pin = 0; pin < 4; pin += 1) {
      ctx.fillRect(px + 4 + pin * 4.5, 40, 2, 7);
    }
    // Tiny link LEDs above each port
    ctx.fillStyle = p % 3 === 0 ? '#e5a93c' : '#2cc27e';
    ctx.fillRect(px + 2, 26, 5, 4);
    ctx.fillStyle = '#2cc27e';
    ctx.fillRect(px + 16, 26, 5, 4);
  }

  // Bottom horizontal accent slot
  ctx.fillStyle = '#0a1012';
  ctx.fillRect(118, 92, 360, 24);
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(126, 100, 120, 6);
  ctx.globalAlpha = 1;

  return finalizeTexture(c);
}


/** Brushed radial metal texture for PostgreSQL silver database platter caps. */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#a9bdbc';
  ctx.fillRect(0, 0, 256, 256);
  const cx = 128;
  const cy = 128;
  for (let r = 8; r < 128; r += 2) {
    ctx.strokeStyle = r % 4 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(18,32,34,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const rad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 126);
  rad.addColorStop(0, 'rgba(255,255,255,0.22)');
  rad.addColorStop(0.7, 'rgba(255,255,255,0)');
  rad.addColorStop(1, 'rgba(15,28,30,0.22)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeTexture(c);
}


/** Tall datacenter cabinet front texture with rows of drive bays & blue/green LEDs. */
export function createCabinetFrontTexture(accentHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#121c20';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle side rails
  ctx.fillStyle = '#24343a';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(242, 0, 14, 512);

  const bays = 10;
  for (let i = 0; i < bays; i += 1) {
    const y = 20 + i * 47;
    ctx.fillStyle = '#1b282d';
    ctx.fillRect(24, y, 208, 38);
    ctx.strokeStyle = 'rgba(210,230,225,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, y, 208, 38);

    // Perforated vent dots
    ctx.fillStyle = '#090e10';
    for (let dx = 36; dx < 168; dx += 12) {
      ctx.fillRect(dx, y + 10, 7, 7);
      ctx.fillRect(dx, y + 22, 7, 7);
    }

    // Dual drive status LEDs
    ctx.fillStyle = i % 3 === 0 ? accentHex : '#2cc27e';
    ctx.fillRect(184, y + 15, 16, 7);
    ctx.fillStyle = accentHex;
    ctx.fillRect(206, y + 15, 12, 7);
  }
  return finalizeTexture(c);
}


/** Laptop / workstation keyboard texture. */
export function createKeyboardTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#171f22';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#2d3b40';
  for (let r = 0; r < 4; r += 1) {
    const cols = r === 3 ? 6 : 12;
    for (let col = 0; col < cols; col += 1) {
      const kw = r === 3 && col === 2 ? 78 : 16;
      const kx = r === 3 && col > 2 ? 12 + col * 19 + 62 : 12 + col * 19;
      if (kx + kw > 246) continue;
      ctx.fillRect(kx, 10 + r * 20, kw, 14);
    }
  }
  return finalizeTexture(c);
}


/** Miniature Sywit dashboard screen texture for Browser Host monitor. */
export function createDashboardScreenTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 288);
  ctx.fillStyle = '#0c1820';
  ctx.fillRect(0, 0, 512, 288);

  ctx.fillStyle = '#192a35';
  ctx.fillRect(0, 0, 512, 28);
  ['#e85656', '#e5a93c', '#2cc27e'].forEach((col, idx) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(18 + idx * 16, 14, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#0e1b22';
  ctx.fillRect(72, 7, 320, 14);
  ctx.fillStyle = '#5fc8ff';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('http://localhost  —  Sywit Portal', 82, 17.5);

  ctx.fillStyle = '#12222c';
  ctx.fillRect(0, 28, 86, 260);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(10, 44, 66, 22);
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = 'rgba(155,179,173,0.4)';
    ctx.fillRect(14, 82 + i * 26, 56, 10);
  }

  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = '#152936';
    ctx.fillRect(104 + i * 132, 44, 120, 54);
    ctx.fillStyle = i === 1 ? '#2cc27e' : '#4da3e8';
    ctx.fillRect(114 + i * 132, 56, 56, 6);
    ctx.fillStyle = '#e5f0ee';
    ctx.fillRect(114 + i * 132, 72, 82, 12);
  }

  ctx.fillStyle = '#132430';
  ctx.fillRect(104, 114, 384, 154);
  const bars = [44, 68, 56, 92, 78, 114, 102, 122];
  bars.forEach((h, i) => {
    ctx.fillStyle = i === bars.length - 1 ? '#2cc27e' : '#3b82f6';
    ctx.fillRect(126 + i * 44, 248 - h, 26, h);
  });

  ctx.strokeStyle = '#6df0b5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  bars.forEach((h, i) => {
    const x = 139 + i * 44;
    const y = 236 - h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  return finalizeTexture(c);
}


/** Warning triangle screen for compromised laptops & internal PC bots. */
export function createAlertScreenTexture(accent: string, label: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#141213';
  ctx.fillRect(0, 0, 256, 160);

  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 160; y += 6) ctx.fillRect(0, y, 256, 2);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 148);

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(128, 30);
  ctx.lineTo(168, 104);
  ctx.lineTo(88, 104);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#141213';
  ctx.fillRect(123, 52, 10, 28);
  ctx.beginPath();
  ctx.arc(128, 91, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, 128, 134);

  return finalizeTexture(c);
}


/** Live animated oscilloscope CanvasTexture for Locust Master dual monitors. */
export function createLiveOscilloscope(): {
  texture: THREE.CanvasTexture;
  draw: (elapsed: number, secure: boolean) => void;
} {
  const [c, ctx] = makeCanvas(384, 216);
  const texture = finalizeTexture(c);

  const draw = (elapsed: number, secure: boolean) => {
    ctx.fillStyle = '#0a1517';
    ctx.fillRect(0, 0, 384, 216);

    ctx.strokeStyle = 'rgba(92,156,230,0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 384; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 216);
      ctx.stroke();
    }
    for (let y = 0; y <= 216; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(384, y);
      ctx.stroke();
    }

    const rpsCol = secure ? '#e5a93c' : '#ff5e5e';
    ctx.strokeStyle = rpsCol;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let x = 16; x < 368; x += 10) {
      const y =
        96 +
        Math.sin(x * 0.055 + elapsed * 3.8) * (secure ? 24 : 36) +
        Math.cos(x * 0.14 - elapsed * 2.4) * 12;
      if (x === 16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#2cc27e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = 16; x < 368; x += 10) {
      const y = 152 + Math.sin(x * 0.045 + elapsed * 2.2 + 1.2) * 15;
      if (x === 16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = '#e5f0ee';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(secure ? 'RPS: 627/s [403]' : 'RPS: 194/s [504]', 18, 28);
    ctx.fillStyle = '#2cc27e';
    ctx.fillText('WORKERS: 4 LIVE', 236, 28);
    texture.needsUpdate = true;
  };

  draw(0, true);
  return { texture, draw };
}

/** Matte-black ESP32-S3 DevKitC PCB surface texture. */
export function createEsp32PcbTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 224);
  ctx.fillStyle = '#141619';
  ctx.fillRect(0, 0, 512, 224);

  // Subtle copper traces under solder mask
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const y = 32 + i * 20;
    ctx.beginPath();
    ctx.moveTo(84, y);
    ctx.lineTo(148, y);
    ctx.lineTo(168, 112);
    ctx.stroke();
  }

  // Pin header pad rings along both sides
  for (let i = 0; i < 14; i += 1) {
    const px = 42 + i * 32;
    [16, 208].forEach((py) => {
      ctx.fillStyle = '#e5bf52';
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0e1012';
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Gold meander antenna pattern on left end
  ctx.strokeStyle = '#e5bf52';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(22, 46);
  ctx.lineTo(22, 178);
  ctx.lineTo(38, 178);
  ctx.lineTo(38, 62);
  ctx.lineTo(54, 62);
  ctx.lineTo(54, 178);
  ctx.lineTo(70, 178);
  ctx.lineTo(70, 62);
  ctx.stroke();

  ctx.fillStyle = 'rgba(237, 243, 239, 0.85)';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('ESP32-S3-DevKitC', 284, 38);
  ctx.font = '10px monospace';
  ctx.fillStyle = 'rgba(237, 243, 239, 0.58)';
  ctx.fillText('EN', 392, 186);
  ctx.fillText('BOOT', 380, 56);

  return finalizeTexture(c);
}


/** Sywit server side panel graphic (lightning + React orbital atom look). */
export function createServerPanelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 384);
  ctx.fillStyle = '#142026';
  ctx.fillRect(0, 0, 256, 384);

  ctx.strokeStyle = 'rgba(56, 207, 142, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 228, 356);

  ctx.fillStyle = '#38cf8e';
  ctx.beginPath();
  ctx.moveTo(142, 58);
  ctx.lineTo(86, 152);
  ctx.lineTo(126, 152);
  ctx.lineTo(114, 214);
  ctx.lineTo(174, 120);
  ctx.lineTo(132, 120);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(128, 286);
  ctx.strokeStyle = '#56b5ff';
  ctx.lineWidth = 4;
  [0, Math.PI / 3, -Math.PI / 3].forEach((rot) => {
    ctx.save();
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
  ctx.fillStyle = '#7cd1ff';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return finalizeTexture(c);
}
/** Realistic printed self-healing cutting mat texture with cm ruler border and crisp grid. */
export function createMatRulerTexture(
  baseHex: string,
  gridRgba: string,
  majorRgba: string,
  borderRgba: string,
  textRgba: string
): THREE.CanvasTexture {
  const w = 1536;
  const h = 1024;
  const [c, ctx] = makeCanvas(w, h);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle matte rubber speckle grain
  for (let i = 0; i < 16000; i += 1) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.032)';
    ctx.fillRect(x, y, 2, 2);
  }

  const pad = 64;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;
  const cell = innerW / 24; // 24 cm wide x ~16 cm tall feel (clean square cells)

  // Minor grid
  ctx.strokeStyle = gridRgba;
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 48; i += 1) {
    const x = pad + (i * cell) / 2;
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, h - pad);
    ctx.stroke();
  }
  const rows = Math.floor(innerH / (cell / 2));
  for (let j = 0; j <= rows; j += 1) {
    const y = pad + (j * cell) / 2;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
    ctx.stroke();
  }

  // Major grid
  ctx.strokeStyle = majorRgba;
  ctx.lineWidth = 2.0;
  for (let i = 0; i <= 24; i += 1) {
    const x = pad + i * cell;
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, h - pad);
    ctx.stroke();
  }
  const majorRows = Math.round(innerH / cell);
  for (let j = 0; j <= majorRows; j += 1) {
    const y = pad + j * cell;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
    ctx.stroke();
  }

  // Diagonal 45° / 30° faint guide lines like a real hobby cutting mat
  ctx.strokeStyle = gridRgba;
  ctx.lineWidth = 1.1;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(pad, h - pad);
  ctx.lineTo(pad + innerH, pad);
  ctx.moveTo(w - pad, h - pad);
  ctx.lineTo(w - pad - innerH, pad);
  ctx.stroke();
  ctx.setLineDash([]);

  // Outer ruler border box
  ctx.strokeStyle = borderRgba;
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, innerW, innerH);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(pad - 6, pad - 6, innerW + 12, innerH + 12);

  // Ruler tick marks + numbers
  ctx.fillStyle = textRgba;
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 24; i += 1) {
    const x = pad + i * cell;
    // Top & bottom major ticks
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, pad - 18);
    ctx.moveTo(x, h - pad);
    ctx.lineTo(x, h - pad + 18);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.fillText(String(i * 2), x, pad - 34);
      ctx.fillText(String(i * 2), x, h - pad + 34);
    }
    if (i < 24) {
      const mx = x + cell / 2;
      ctx.beginPath();
      ctx.moveTo(mx, pad);
      ctx.lineTo(mx, pad - 10);
      ctx.moveTo(mx, h - pad);
      ctx.lineTo(mx, h - pad + 10);
      ctx.stroke();
    }
  }
  for (let j = 0; j <= majorRows; j += 1) {
    const y = pad + j * cell;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(pad - 18, y);
    ctx.moveTo(w - pad, y);
    ctx.lineTo(w - pad + 18, y);
    ctx.stroke();
    if (j % 2 === 0) {
      ctx.fillText(String(j * 2), pad - 36, y);
      ctx.fillText(String(j * 2), w - pad + 36, y);
    }
  }

  // Printed model designation in bottom-right corner
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('A2 SELF-HEALING CUTTING MAT  ·  SYWIT LAB 48×30 CM', w - pad - 14, h - pad - 16);

  return finalizeTexture(c);
}

/** Butcher-block oak/walnut/birch workbench woodgrain texture. */
export function createWoodTexture(baseHex: string, grainHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 1024);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 1024, 1024);

  const strips = 8;
  const stripH = 1024 / strips;
  const baseCol = new THREE.Color(baseHex);
  const grainCol = new THREE.Color(grainHex);

  for (let s = 0; s < strips; s += 1) {
    const tint = (Math.random() - 0.5) * 0.07;
    const stripCol = baseCol.clone().offsetHSL(0, 0, tint);
    ctx.fillStyle = `#${stripCol.getHexString()}`;
    ctx.fillRect(0, s * stripH, 1024, stripH);

    // Wood grain streaks
    for (let g = 0; g < 36; g += 1) {
      const gy = s * stripH + Math.random() * stripH;
      const alpha = 0.08 + Math.random() * 0.14;
      ctx.strokeStyle = `rgba(${Math.round(grainCol.r * 255)}, ${Math.round(grainCol.g * 255)}, ${Math.round(grainCol.b * 255)}, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1 + Math.random() * 2.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= 1024; x += 64) {
        ctx.lineTo(x, gy + Math.sin(x * 0.012 + g * 1.4) * 3.2);
      }
      ctx.stroke();
    }

    // Subtle plank seam
    ctx.strokeStyle = 'rgba(25, 16, 8, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, s * stripH);
    ctx.lineTo(1024, s * stripH);
    ctx.stroke();
  }

  return finalizeTexture(c, 2, 2);
}

/** Workshop pegboard perforated panel texture. */
export function createPegboardTexture(wallHex: string, holeHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);

  // Faint vertical board grooves
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 508, 508);

  // Peg holes grid
  ctx.fillStyle = holeHex;
  for (let y = 32; y < 512; y += 32) {
    for (let x = 32; x < 512; x += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(c, 4, 2);
}

/** Handwritten workshop sticky note texture. */
export function createStickyNoteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f8e487';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(210, 175, 50, 0.28)';
  ctx.fillRect(0, 0, 256, 36);
  ctx.fillStyle = '#33302b';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('SYWIT LAB:', 22, 74);
  ctx.font = '19px monospace';
  ctx.fillText('• Web + DB', 22, 118);
  ctx.fillText('  1 paket!', 22, 146);
  ctx.fillText('• Nginx :80', 22, 188);
  ctx.fillText('• Mode Edit', 22, 224);
  return finalizeTexture(c);
}

/** Printed cardstock label badge for the shared Sywit Web + DB bundle baseplate. */
export function createBundlePlateTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = '#e6eae6';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#2b7a5a';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 84);
  ctx.fillStyle = '#1d4d3a';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAKET: SYWIT WEB + DB', 256, 48);
  return finalizeTexture(c);
}

/** Painted concrete cinderblock garage wall with lower wainscoting dado rail. */
export function createGarageWallTexture(
  wallHex: string,
  mortarHex: string,
  dadoHex: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 1024);
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle stucco / masonry plaster grain
  for (let i = 0; i < 14000; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Painted cinderblock running-bond masonry courses
  const rows = 16;
  const cols = 8;
  const rowH = 1024 / rows;
  const colW = 1024 / cols;

  // Lower workshop wainscoting / dado zone (bottom 42% of wall)
  const dadoY = Math.round(1024 * 0.58);
  ctx.fillStyle = dadoHex;
  ctx.fillRect(0, dadoY, 1024, 1024 - dadoY);

  // Accent hazard / shop stripe along the dado rail
  ctx.fillStyle = '#c99430';
  ctx.fillRect(0, dadoY - 12, 1024, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, dadoY, 1024, 6);

  // Cinderblock mortar lines over both upper & lower wall
  ctx.strokeStyle = mortarHex;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 3;
  for (let r = 0; r <= rows; r += 1) {
    const y = r * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();

    const offset = r % 2 === 0 ? 0 : colW / 2;
    for (let col = 0; col <= cols; col += 1) {
      const x = (col * colW + offset) % 1024;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Subtle floor grime gradient near bottom baseboard
  const grime = ctx.createLinearGradient(0, 880, 0, 1024);
  grime.addColorStop(0, 'rgba(0,0,0,0)');
  grime.addColorStop(1, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 880, 1024, 144);

  return finalizeTexture(c, 3, 1);
}

/** Poured garage concrete floor with expansion joints, aggregate speckles, and workshop patina. */
export function createConcreteFloorTexture(
  baseHex: string,
  jointHex: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 1024);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 1024, 1024);

  // Broad subtle tonal clouds (troweled concrete variation)
  for (let i = 0; i < 65; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = 45 + Math.random() * 110;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    const shade = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
    g.addColorStop(0, shade);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine stone aggregate speckle
  for (let i = 0; i < 18000; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.065)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Concrete slab expansion joints (2x2 slabs per tile)
  ctx.strokeStyle = jointHex;
  ctx.lineWidth = 4;
  [0, 512, 1024].forEach((p) => {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  });

  // Hairline micro-crack detail
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(190, 210);
  ctx.lineTo(245, 252);
  ctx.lineTo(298, 240);
  ctx.lineTo(355, 290);
  ctx.stroke();

  return finalizeTexture(c, 5, 5);
}

/** Classic analog workshop wall clock face. */
export function createClockFaceTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#f5f2e9';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dial shadow ring
  const grad = ctx.createRadialGradient(256, 256, 170, 256, 256, 248);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Minute & hour ticks
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r0 = isHour ? 192 : 210;
    const r1 = 228;
    ctx.strokeStyle = isHour ? '#1e2226' : '#6c7278';
    ctx.lineWidth = isHour ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
    ctx.lineTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Hour numerals
  ctx.fillStyle = '#1d2226';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let h = 1; h <= 12; h += 1) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(h), 256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160);
  }

  ctx.fillStyle = '#5c6670';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('SYWIT GARAGE', 256, 178);
  ctx.font = '14px monospace';
  ctx.fillText('QUARTZ', 256, 342);

  // Hour hand (~10:10 iconic watch framing)
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate((-55 * Math.PI) / 180);
  ctx.fillStyle = '#1b1f22';
  ctx.fillRect(-9, -110, 18, 126);
  ctx.restore();

  // Minute hand
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate((62 * Math.PI) / 180);
  ctx.fillStyle = '#1b1f22';
  ctx.fillRect(-6, -158, 12, 176);
  ctx.restore();

  // Red second hand
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate((195 * Math.PI) / 180);
  ctx.fillStyle = '#cc3830';
  ctx.fillRect(-2.5, -172, 5, 206);
  ctx.restore();

  // Center pin
  ctx.fillStyle = '#cc3830';
  ctx.beginPath();
  ctx.arc(256, 256, 11, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c);
}

/** Framed garage technical architecture poster. */
export function createBlueprintPosterTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 640);
  ctx.fillStyle = '#1d3c57';
  ctx.fillRect(0, 0, 512, 640);

  // Blueprint grid
  ctx.strokeStyle = 'rgba(210, 235, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 640);
    ctx.stroke();
  }
  for (let y = 0; y <= 640; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Outer blueprint border
  ctx.strokeStyle = 'rgba(235, 246, 255, 0.8)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 600);

  // Header strip
  ctx.fillStyle = '#e0a932';
  ctx.fillRect(28, 28, 456, 56);
  ctx.fillStyle = '#17232c';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SYWIT LAB · BLUEPRINT', 256, 65);

  // Technical diagram boxes & routing lines
  ctx.strokeStyle = '#d9f0ff';
  ctx.fillStyle = 'rgba(217, 240, 255, 0.1)';
  ctx.lineWidth = 3;
  const boxes = [
    [60, 140, 150, 90, 'EDGE :80'],
    [300, 140, 150, 90, 'WEB :8000'],
    [300, 290, 150, 90, 'PG :5432'],
    [60, 290, 150, 90, 'BOT LAB'],
  ] as const;
  boxes.forEach(([bx, by, bw, bh, lbl]) => {
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = '#eef8ff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(lbl, bx + bw / 2, by + bh / 2 + 6);
    ctx.fillStyle = 'rgba(217, 240, 255, 0.1)';
  });

  // Connecting schematic arrows
  ctx.beginPath();
  ctx.moveTo(210, 185);
  ctx.lineTo(300, 185);
  ctx.moveTo(375, 230);
  ctx.lineTo(375, 290);
  ctx.moveTo(135, 290);
  ctx.lineTo(135, 230);
  ctx.stroke();

  // Bottom title block
  ctx.strokeStyle = 'rgba(235, 246, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 460, 448, 144);
  ctx.fillStyle = '#e8f5ff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('3-NETWORK DOCKER SPEC', 50, 500);
  ctx.font = '16px monospace';
  ctx.fillStyle = '#b4d8f2';
  ctx.fillText('• edge_public  : 172.30.0.0/24', 50, 534);
  ctx.fillText('• corp_internal: 172.28.0.0/24', 50, 562);
  ctx.fillText('• ext_attacker : 172.29.0.0/24', 50, 590);

  return finalizeTexture(c);
}

/** Yellow/black garage workshop safety sign. */
export function createWarningSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#e2ae2c';
  ctx.fillRect(0, 0, 512, 256);

  // Diagonal hazard stripes at top & bottom
  ctx.fillStyle = '#1c1e20';
  for (let x = -60; x < 580; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 4, 34);
    ctx.lineTo(x - 20, 34);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, 222);
    ctx.lineTo(x + 24, 222);
    ctx.lineTo(x + 4, 256);
    ctx.lineTo(x - 20, 256);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#181a1c';
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('GARAGE LAB', 256, 122);
  ctx.font = 'bold 26px monospace';
  ctx.fillText('WORKBENCH ZONE · ESD SAFE', 256, 176);

  return finalizeTexture(c);
}

/** Digital multimeter front face texture. */
export function createMultimeterTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 440);
  ctx.fillStyle = '#25292e';
  ctx.fillRect(0, 0, 256, 440);

  // Recessed LCD screen
  ctx.fillStyle = '#8fa488';
  ctx.fillRect(28, 30, 200, 96);
  ctx.strokeStyle = '#14171a';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 30, 200, 96);
  ctx.fillStyle = '#182419';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('12.04V', 214, 96);
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DC AUTO', 38, 52);

  // Function buttons
  ['#d8a12b', '#4177b5', '#4b525a'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(36 + i * 64, 144, 52, 22);
  });

  // Rotary selector dial markings
  ctx.strokeStyle = '#d4d8dd';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 256, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e0e4e8';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('OFF', 128, 178);
  ctx.fillText('V⎓', 56, 224);
  ctx.fillText('V~', 200, 224);
  ctx.fillText('Ω', 56, 294);
  ctx.fillText('mA', 200, 294);

  // 3 banana probe jacks at bottom
  [
    { x: 64, col: '#cc3b34', lbl: '10A' },
    { x: 128, col: '#181a1d', lbl: 'COM' },
    { x: 192, col: '#cc3b34', lbl: 'VΩ' },
  ].forEach((j) => {
    ctx.fillStyle = j.col;
    ctx.beginPath();
    ctx.arc(j.x, 378, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c0e10';
    ctx.beginPath();
    ctx.arc(j.x, 378, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfd5db';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(j.lbl, j.x, 420);
  });

  return finalizeTexture(c);
}

/** Open workshop engineering notebook page with grid & handwritten topology notes. */
export function createNotebookTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#f5f0e2';
  ctx.fillRect(0, 0, 512, 384);

  // Faint blueprint graph grid on paper
  ctx.strokeStyle = 'rgba(110, 155, 195, 0.25)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }
  for (let y = 0; y <= 384; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Center spine crease
  const spine = ctx.createLinearGradient(240, 0, 272, 0);
  spine.addColorStop(0, 'rgba(0,0,0,0)');
  spine.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  spine.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spine;
  ctx.fillRect(240, 0, 32, 384);

  // Left page checklist notes
  ctx.fillStyle = '#253242';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('LAB CHECKLIST', 24, 46);
  ctx.font = '15px monospace';
  ctx.fillText('[x] Nginx :80', 24, 86);
  ctx.fillText('[x] Geo 403', 24, 118);
  ctx.fillText('[x] Limit 429', 24, 150);
  ctx.fillText('[ ] Skenario 4', 24, 182);
  ctx.fillText('[ ] Bahas MFA', 24, 214);

  // Right page quick box sketch
  ctx.strokeStyle = '#2c4a66';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(286, 54, 190, 58);
  ctx.strokeRect(286, 166, 190, 58);
  ctx.strokeRect(286, 276, 190, 58);
  ctx.beginPath();
  ctx.moveTo(380, 112);
  ctx.lineTo(380, 166);
  ctx.moveTo(380, 224);
  ctx.lineTo(380, 276);
  ctx.stroke();

  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('NGINX GATEWAY', 381, 88);
  ctx.fillText('SYWIT WEB', 381, 200);
  ctx.fillText('POSTGRES DB', 381, 310);

  return finalizeTexture(c);
}

/** Engraved stainless steel workbench ruler texture. */
export function createSteelRulerTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 768);
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#c6cdd2');
  grad.addColorStop(0.5, '#dfe4e8');
  grad.addColorStop(1, '#b6bec4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 768);

  // Subtle horizontal brushed sheen lines
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 60; i += 1) {
    const x = Math.random() * 128;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 768);
    ctx.stroke();
  }

  // Metric ticks along left & right edges
  ctx.strokeStyle = '#1f2529';
  ctx.fillStyle = '#1f2529';
  ctx.font = 'bold 16px monospace';
  for (let mm = 0; mm <= 150; mm += 1) {
    const y = 24 + mm * 4.8;
    const isCm = mm % 10 === 0;
    const isHalf = mm % 5 === 0;
    const len = isCm ? 36 : isHalf ? 24 : 14;
    ctx.lineWidth = isCm ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(len, y);
    ctx.moveTo(128, y);
    ctx.lineTo(128 - len * 0.65, y);
    ctx.stroke();
    if (isCm) {
      ctx.fillText(String(mm / 10), 44, y + 5);
    }
  }

  return finalizeTexture(c);
}

/** Workshop aerosol spray can label (WD-40 / Contact Cleaner). */
export function createAerosolLabelTexture(
  bgHex: string,
  bandHex: string,
  title: string,
  subtitle: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = bandHex;
  ctx.fillRect(0, 58, 512, 114);
  ctx.fillStyle = '#14181c';
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(title, 256, 126);
  ctx.font = 'bold 20px monospace';
  ctx.fillText(subtitle, 256, 158);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px monospace';
  ctx.fillText('WORKSHOP INDUSTRIAL GRADE · 400ML', 256, 214);
  return finalizeTexture(c);
}

/** Ceramic workshop mug exterior glaze texture. */
export function createMugLabelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#ded6c8';
  ctx.fillRect(0, 0, 512, 256);

  // Stoneware dark clay rim & base band
  ctx.fillStyle = '#384b47';
  ctx.fillRect(0, 0, 512, 24);
  ctx.fillStyle = '#8b684b';
  ctx.fillRect(0, 212, 512, 44);

  // Subtle speckled ceramic glaze dots
  for (let i = 0; i < 420; i += 1) {
    ctx.fillStyle = 'rgba(70, 58, 45, 0.25)';
    ctx.fillRect(Math.random() * 512, 24 + Math.random() * 188, 3, 3);
  }

  // Printed badge on both sides
  [128, 384].forEach((cx) => {
    ctx.fillStyle = '#2d443f';
    ctx.fillRect(cx - 56, 92, 112, 58);
    ctx.fillStyle = '#f4efe4';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('SYWIT', cx, 122);
    ctx.font = 'bold 12px monospace';
    ctx.fillText('LAB BENCH', cx, 140);
  });

  return finalizeTexture(c);
}
