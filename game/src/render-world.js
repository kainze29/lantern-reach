// Drawing the Reach: nebula, stars, planets that read as places, the plotted
// course, the skiff with its thrust flame, and the minimap. Canvas only.
import { WORLD, scanRadius } from './world-data.js';
import { estimateFuel } from './ship-physics.js';

export const VIEW = { width: 892, height: 720 };

function seeded(index, salt) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function drawNebula(ctx, cam, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#0a1030');
  gradient.addColorStop(0.55, '#0d1440');
  gradient.addColorStop(1, '#160f38');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const blobs = [
    ['rgba(46,120,200,0.46)', 500, 300, 460], ['rgba(128,60,200,0.42)', 1500, 900, 560],
    ['rgba(20,190,170,0.34)', 2300, 500, 520], ['rgba(230,120,60,0.28)', 2600, 1400, 480],
    ['rgba(70,80,220,0.44)', 900, 1700, 540], ['rgba(200,60,140,0.27)', 3100, 800, 420],
  ];
  for (const [color, x, y, r] of blobs) {
    const sx = x - cam.x * 0.55;
    const sy = y - cam.y * 0.55;
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  }
  for (let layer = 0; layer < 3; layer += 1) {
    const parallax = [0.25, 0.5, 0.8][layer];
    const count = [260, 190, 120][layer];
    for (let i = 0; i < count; i += 1) {
      const wx = seeded(i, layer + 1) * WORLD.width;
      const wy = seeded(i, layer + 11) * WORLD.height;
      const sx = wx - cam.x * parallax;
      const sy = wy - cam.y * parallax;
      if (sx < -4 || sy < -4 || sx > VIEW.width + 4 || sy > VIEW.height + 4) continue;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + i * 1.3);
      ctx.globalAlpha = (0.55 + layer * 0.22) * twinkle;
      ctx.fillStyle = i % 7 === 0 ? '#ffe9b0' : '#dfe9ff';
      const size = layer === 2 && i % 9 === 0 ? 3 : 1.8;
      ctx.fillRect(sx, sy, size, size);
    }
  }
  ctx.globalAlpha = 1;
}

function planetBody(ctx, site, x, y, time) {
  const r = site.r;
  const [light, mid, dark] = site.hue || ['#cfd8ff', '#7a8ac9', '#2c3a6e'];
  if (site.kind === 'gas') drawRings(ctx, x, y, r, false);
  const glow = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 1.55);
  glow.addColorStop(0, mid + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 1.55, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(x - r * 0.42, y - r * 0.42, r * 0.12, x, y, r * 1.12);
  body.addColorStop(0, light);
  body.addColorStop(0.52, mid);
  body.addColorStop(1, dark);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  drawSurface(ctx, site, x, y, r, time);
  const shade = ctx.createLinearGradient(x - r, y, x + r, y);
  shade.addColorStop(0.55, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(2,4,18,0.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.7, Math.PI * 1.55); ctx.stroke();
  if (site.kind === 'gas') drawRings(ctx, x, y, r, true);
}

function drawRings(ctx, x, y, r, front) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  for (const [radius, width, alpha] of [[1.42, 15, 0.9], [1.66, 9, 0.65], [1.88, 5, 0.45]]) {
    ctx.strokeStyle = `rgba(255,214,150,${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * radius, r * radius * 0.34, 0, front ? 0.12 : Math.PI + 0.12, front ? Math.PI - 0.12 : Math.PI * 2 - 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSurface(ctx, site, x, y, r, time) {
  ctx.lineWidth = 2;
  if (site.kind === 'ocean') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(x - r * 0.3 + i * 7, y - r * 0.45 + i * r * 0.17, r * (0.32 + i * 0.05), 0.3, 2.4);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(120,255,190,0.75)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.34, y + r * 0.28, r * 0.3, r * 0.16, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === 'desert' || site.kind === 'gas' || site.kind === 'storm') {
    for (let i = -3; i <= 3; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(60,20,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(x, y + i * r * 0.26 + Math.sin(time * 0.3 + i) * 2, r * 1.02, r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (site.kind === 'storm') {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r * 0.34, time * 0.4, time * 0.4 + 4.4); ctx.stroke();
      ctx.fillStyle = '#baffd9';
      ctx.beginPath(); ctx.arc(x, y, r * 0.13, 0, Math.PI * 2); ctx.fill();
    }
    if (site.kind === 'gas') {
      ctx.fillStyle = 'rgba(255,120,80,0.85)';
      ctx.beginPath(); ctx.ellipse(x + r * 0.34, y + r * 0.3, r * 0.24, r * 0.13, -0.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (site.kind === 'ice' || site.kind === 'crystal') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i += 1) {
      const a = seeded(i, 31) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.15, y + Math.sin(a) * r * 0.15);
      ctx.lineTo(x + Math.cos(a + 0.4) * r * 0.8, y + Math.sin(a + 0.4) * r * 0.8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.82, r * 0.55, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === 'lava' || site.kind === 'star') {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      const a = seeded(i, 47) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55);
      ctx.lineTo(x + Math.cos(a + 0.5) * r * 0.95, y + Math.sin(a + 0.5) * r * 0.95);
      ctx.stroke();
    }
  } else if (site.kind === 'jungle') {
    for (let i = 0; i < 16; i += 1) {
      const a = seeded(i, 61) * Math.PI * 2;
      const d = seeded(i, 67) * r * 0.75;
      ctx.fillStyle = i % 3 ? 'rgba(20,90,40,0.55)' : 'rgba(170,255,150,0.5)';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.1 + seeded(i, 71) * 0.13), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'choir') {
    ctx.strokeStyle = 'rgba(255,243,200,0.9)';
    for (let ring = 1; ring <= 3; ring += 1) {
      ctx.beginPath(); ctx.arc(x, y, r * ring * 0.26, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + time * 0.05;
      ctx.fillStyle = '#fff3c8';
      ctx.fillRect(x + Math.cos(a) * r * 0.78 - 2, y + Math.sin(a) * r * 0.78 - 5, 4, 10);
    }
  }
}

function drawStructure(ctx, site, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  if (site.kind === 'dock') {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 110);
    glow.addColorStop(0, 'rgba(255,200,87,0.5)');
    glow.addColorStop(1, 'rgba(255,200,87,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 110, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#8fe8dc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 27, time * 0.4, time * 0.4 + 4.6); ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(-4, -52, 8, 104);
    ctx.fillRect(-52, -4, 104, 8);
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.arc(0, 0, 11 + Math.sin(time * 2.4) * 1.6, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.78;
      ctx.fillStyle = '#2ee6c8';
      ctx.beginPath(); ctx.arc(Math.cos(a) * 38, Math.sin(a) * 38, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (site.kind === 'derelict') {
    ctx.rotate(0.7);
    ctx.fillStyle = '#5a6a8a';
    ctx.beginPath();
    ctx.moveTo(-34, 0); ctx.lineTo(10, -11); ctx.lineTo(38, -4); ctx.lineTo(20, 8); ctx.lineTo(-22, 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#39496b';
    ctx.fillRect(-12, -26, 26, 12);
    ctx.fillRect(-30, 8, 20, 14);
    ctx.fillStyle = Math.sin(time * 3) > 0 ? '#ff7a59' : '#7a2d1d';
    ctx.beginPath(); ctx.arc(30, -4, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === 'comet') {
    const tail = ctx.createLinearGradient(0, 0, -170, -64);
    tail.addColorStop(0, 'rgba(160,240,255,0.85)');
    tail.addColorStop(1, 'rgba(160,240,255,0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(6, -12); ctx.lineTo(-180, -78); ctx.lineTo(-150, -6); ctx.lineTo(8, 14);
    ctx.closePath(); ctx.fill();
    const head = ctx.createRadialGradient(-7, -7, 2, 0, 0, 27);
    head.addColorStop(0, '#ffffff'); head.addColorStop(0.55, '#a8dcff'); head.addColorStop(1, '#4a7fb8');
    ctx.fillStyle = head;
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === 'spire') {
    ctx.fillStyle = '#4a5578';
    ctx.beginPath();
    ctx.moveTo(-30, 26); ctx.lineTo(-8, -6); ctx.lineTo(16, -12); ctx.lineTo(32, 24);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#dfe9ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -52); ctx.stroke();
    ctx.strokeStyle = '#2ee6c8'; ctx.lineWidth = 2.4;
    for (let i = 1; i <= 3; i += 1) {
      const rr = i * 15 + ((time * 22) % 15);
      ctx.globalAlpha = Math.max(0, 0.85 - rr / 70);
      ctx.beginPath(); ctx.arc(0, -52, rr, -0.7, 0.7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#7dffd4';
    ctx.beginPath(); ctx.arc(0, -52, 5, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === 'belt') {
    ctx.fillStyle = 'rgba(190,170,150,0.9)';
    for (let i = 0; i < 10; i += 1) {
      const a = seeded(i, 83) * Math.PI * 2 + time * 0.03;
      const d = 24 + seeded(i, 89) * 66;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.72, 4 + seeded(i, 97) * 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'star') {
    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 190);
    glow.addColorStop(0, 'rgba(255,190,80,0.75)');
    glow.addColorStop(0.4, 'rgba(255,130,50,0.28)');
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 190, 0, Math.PI * 2); ctx.fill();
    planetBody(ctx, site, 0, 0, time);
  }
  ctx.restore();
}

function drawLabel(ctx, site, x, y) {
  const label = site.charted ? `✓ ${site.short}` : site.short;
  ctx.font = '700 13px "Avenir Next", "Segoe UI", sans-serif';
  const width = ctx.measureText(label).width + 18;
  const ly = y + site.r + 14;
  ctx.fillStyle = 'rgba(6,10,30,0.78)';
  ctx.beginPath(); ctx.roundRect(x - width / 2, ly, width, 21, 10); ctx.fill();
  ctx.strokeStyle = site.charted ? 'rgba(46,230,200,0.8)' : 'rgba(255,200,87,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = site.charted ? '#7dffd4' : '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, ly + 15);
  ctx.textAlign = 'left';
}

export function drawShip(ctx, ship, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  ctx.scale(1.45, 1.45);
  if (ship.thrusting) {
    const flame = (ship.boosting ? 52 : 34) + Math.sin(time * 42) * 7;
    const fire = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    fire.addColorStop(0, '#ffffff');
    fire.addColorStop(0.3, '#ffc857');
    fire.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.moveTo(-13, -6); ctx.lineTo(-14 - flame, 0); ctx.lineTo(-13, 6);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e84a6e';
  ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-20, -19); ctx.lineTo(-13, -2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-20, 19); ctx.lineTo(-13, 2); ctx.closePath(); ctx.fill();
  const hull = ctx.createLinearGradient(0, -11, 0, 11);
  hull.addColorStop(0, '#ffffff');
  hull.addColorStop(0.5, '#ffd9a0');
  hull.addColorStop(1, '#e07840');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(27, 0); ctx.lineTo(8, -10); ctx.lineTo(-15, -8); ctx.lineTo(-19, 0); ctx.lineTo(-15, 8); ctx.lineTo(8, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#123a6e';
  ctx.beginPath(); ctx.ellipse(9, 0, 9, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a8f0ff';
  ctx.beginPath(); ctx.ellipse(12, -1.6, 4.6, 2.4, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffc857';
  ctx.beginPath(); ctx.arc(24, 0, 3.2 + Math.sin(time * 3) * 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMinimap(ctx, state) {
  const w = 178;
  const h = 116;
  const x0 = VIEW.width - w - 14;
  const y0 = VIEW.height - h - 40;
  ctx.fillStyle = 'rgba(6,10,30,0.84)';
  ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(126,231,220,0.5)';
  ctx.stroke();
  ctx.fillStyle = '#8fe8dc';
  ctx.font = '800 9px "Avenir Next", sans-serif';
  ctx.fillText('LANTERN REACH CHART', x0 + 10, y0 + 15);
  const px = (wx) => x0 + 8 + (wx / WORLD.width) * (w - 16);
  const py = (wy) => y0 + 22 + (wy / WORLD.height) * (h - 30);
  for (const site of state.sites) {
    if (site.hidden) continue;
    ctx.fillStyle = site.id === 'dock' ? '#ffc857' : site.charted ? '#2ee6c8' : '#ff9d5c';
    ctx.beginPath();
    ctx.arc(px(site.x), py(site.y), site.id === state.target.id ? 4.6 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,200,87,0.75)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(px(state.ship.x), py(state.ship.y));
  ctx.lineTo(px(state.target.x), py(state.target.y));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px(state.ship.x), py(state.ship.y), 3.6, 0, Math.PI * 2); ctx.fill();
}

export function renderWorld(ctx, state, time) {
  const cam = state.cam;
  drawNebula(ctx, cam, time);
  const toScreen = (wx, wy) => [wx - cam.x, wy - cam.y];

  // Plotted course: dashed line plus its fuel price, the route decision made visible.
  const [shipX, shipY] = toScreen(state.ship.x, state.ship.y);
  const [targetX, targetY] = toScreen(state.target.x, state.target.y);
  ctx.strokeStyle = 'rgba(255,200,87,0.85)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([9, 8]);
  ctx.lineDashOffset = -time * 26;
  ctx.beginPath(); ctx.moveTo(shipX, shipY); ctx.lineTo(targetX, targetY); ctx.stroke();
  ctx.setLineDash([]);
  const midX = (shipX + targetX) / 2;
  const midY = (shipY + targetY) / 2;
  const routeDist = Math.hypot(state.target.x - state.ship.x, state.target.y - state.ship.y);
  if (routeDist > 300 && midX > 40 && midX < VIEW.width - 40 && midY > 70 && midY < VIEW.height - 30) {
    const text = `≈ ${estimateFuel(state.ship, state.target)} fuel`;
    ctx.font = '800 13px "Avenir Next", sans-serif';
    const width = ctx.measureText(text).width + 16;
    ctx.fillStyle = 'rgba(40,26,4,0.88)';
    ctx.beginPath(); ctx.roundRect(midX - width / 2, midY - 12, width, 24, 12); ctx.fill();
    ctx.strokeStyle = '#ffc857'; ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.fillText(text, midX, midY + 4.5);
    ctx.textAlign = 'left';
  }

  for (const site of state.sites) {
    if (site.hidden) continue;
    const [x, y] = toScreen(site.x, site.y);
    if (x < -260 || y < -260 || x > VIEW.width + 260 || y > VIEW.height + 260) continue;
    if (site.id === state.target.id || site.near) {
      ctx.strokeStyle = site.id === state.target.id ? 'rgba(255,200,87,0.9)' : 'rgba(126,231,220,0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = time * 18;
      ctx.beginPath(); ctx.arc(x, y, scanRadius(site), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (['dock', 'derelict', 'comet', 'spire', 'belt', 'star'].includes(site.kind)) {
      drawStructure(ctx, site, x, y, time);
    } else {
      planetBody(ctx, site, x, y, time);
    }
    drawLabel(ctx, site, x, y);
  }

  for (const rock of state.asteroids) {
    const [x, y] = toScreen(rock.x, rock.y);
    if (x < -40 || y < -40 || x > VIEW.width + 40 || y > VIEW.height + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#6e5f52';
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.r * (0.75 + seeded(rock.seed, i) * 0.4);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,200,0.5)';
    ctx.beginPath(); ctx.arc(-rock.r * 0.3, -rock.r * 0.3, rock.r * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  for (const particle of state.particles) {
    const [x, y] = toScreen(particle.x, particle.y);
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath(); ctx.arc(x, y, particle.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (state.scan) {
    const [x, y] = toScreen(state.scan.site.x, state.scan.site.y);
    const progress = state.scan.t / state.scan.duration;
    ctx.strokeStyle = 'rgba(46,230,200,0.95)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(x, y, scanRadius(state.scan.site) * (0.25 + progress * 0.75), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,176,0.9)';
    ctx.beginPath();
    ctx.arc(shipX, shipY, 30, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
  }

  if (!(state.ship.invuln > 0 && Math.floor(time * 10) % 2 === 0)) {
    drawShip(ctx, state.ship, shipX, shipY, time);
  }
  drawMinimap(ctx, state);
}
