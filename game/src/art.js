// Twin Atlas art: every object and backdrop is drawn from primitives,
// large and ink-outlined, so the scene reads as a picture, not as icons
// on a grid. Backdrops are frozen — they never carry a difference.

import { INK } from './themes.js';

function shape(ctx, fill, path) {
  ctx.beginPath();
  path();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
}
function circle(ctx, x, y, r, fill) {
  shape(ctx, fill, () => ctx.arc(x, y, r, 0, Math.PI * 2));
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  shape(ctx, fill, () => ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2));
}
function rect(ctx, x, y, w, h, fill, r = 4) {
  shape(ctx, fill, () => ctx.roundRect(x, y, w, h, r));
}
function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  shape(ctx, fill, () => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); });
}
function line(ctx, x1, y1, x2, y2, colour = INK, w = 3) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = w; ctx.strokeStyle = colour; ctx.stroke();
}
function dots(ctx, s, colour = '#ffffff') {
  ctx.fillStyle = colour;
  for (const [x, y] of [[-0.22, -0.1], [0.05, 0.14], [0.24, -0.22], [-0.05, -0.3]]) {
    ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.055, 0, Math.PI * 2); ctx.fill();
  }
}

// Each kind draws inside a box of `size` px centred on (0,0), facing
// right; the caller applies flip. `c` is the object's colour.
const DRAW = {
  lantern(ctx, s, c) {
    line(ctx, 0, -s * 0.52, 0, -s * 0.34);
    rect(ctx, -s * 0.16, -s * 0.38, s * 0.32, s * 0.1, INK, 3);
    ellipse(ctx, 0, 0, s * 0.34, s * 0.4, c);
    ellipse(ctx, 0, 0, s * 0.16, s * 0.38, '#fff6d8');
    rect(ctx, -s * 0.16, s * 0.34, s * 0.32, s * 0.1, INK, 3);
    line(ctx, 0, s * 0.44, 0, s * 0.56, c, 5);
  },
  crate(ctx, s, c) {
    for (const [x, y] of [[-0.22, -0.3], [0, -0.38], [0.22, -0.3], [-0.11, -0.18], [0.12, -0.18]]) {
      circle(ctx, x * s, y * s, s * 0.15, c);
    }
    rect(ctx, -s * 0.44, -s * 0.12, s * 0.88, s * 0.56, '#b07a45', 5);
    line(ctx, -s * 0.44, s * 0.08, s * 0.44, s * 0.08, '#7c5228', 4);
    line(ctx, -s * 0.44, s * 0.28, s * 0.44, s * 0.28, '#7c5228', 4);
  },
  umbrella(ctx, s, c) {
    shape(ctx, c, () => ctx.arc(0, s * 0.05, s * 0.48, Math.PI, 0));
    for (const x of [-0.32, 0, 0.32]) line(ctx, 0, -s * 0.42, x * s, s * 0.05, '#ffffff', 3);
    line(ctx, 0, -s * 0.48, 0, s * 0.36);
    ctx.beginPath(); ctx.arc(s * 0.1, s * 0.36, s * 0.1, Math.PI, 0, true);
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  },
  cat(ctx, s, c) {
    ellipse(ctx, -s * 0.05, s * 0.22, s * 0.36, s * 0.24, c); // body
    circle(ctx, s * 0.28, -s * 0.14, s * 0.24, c); // head
    tri(ctx, s * 0.12, -s * 0.3, s * 0.16, -s * 0.52, s * 0.3, -s * 0.34, c);
    tri(ctx, s * 0.34, -s * 0.34, s * 0.46, -s * 0.52, s * 0.5, -s * 0.28, c);
    ctx.beginPath(); ctx.arc(-s * 0.42, s * 0.05, s * 0.2, Math.PI * 0.4, Math.PI * 1.5);
    ctx.lineWidth = s * 0.09; ctx.strokeStyle = c; ctx.stroke();
    circle(ctx, s * 0.22, -s * 0.16, s * 0.035, INK);
    circle(ctx, s * 0.38, -s * 0.16, s * 0.035, INK);
    tri(ctx, s * 0.27, -s * 0.08, s * 0.34, -s * 0.08, s * 0.3, -s * 0.03, '#ef476f');
    rect(ctx, -s * 0.3, s * 0.4, s * 0.16, s * 0.1, c, 4);
    rect(ctx, s * 0.12, s * 0.4, s * 0.16, s * 0.1, c, 4);
  },
  teapot(ctx, s, c) {
    ellipse(ctx, 0, s * 0.08, s * 0.36, s * 0.3, c);
    tri(ctx, -s * 0.3, -s * 0.02, -s * 0.56, -s * 0.26, -s * 0.34, s * 0.16, c); // spout
    ctx.beginPath(); ctx.arc(s * 0.4, s * 0.02, s * 0.17, -Math.PI / 2, Math.PI / 2);
    ctx.lineWidth = s * 0.08; ctx.strokeStyle = c; ctx.stroke();
    rect(ctx, -s * 0.16, -s * 0.3, s * 0.32, s * 0.12, INK, 4);
    circle(ctx, 0, -s * 0.36, s * 0.07, '#e9c46a');
  },
  jar(ctx, s, c) {
    rect(ctx, -s * 0.3, -s * 0.34, s * 0.6, s * 0.8, '#fdf6e9', 10);
    rect(ctx, -s * 0.3, -s * 0.02, s * 0.6, s * 0.48, c, 8);
    rect(ctx, -s * 0.34, -s * 0.46, s * 0.68, s * 0.14, '#8a5a33', 4);
    circle(ctx, -s * 0.12, s * 0.14, s * 0.09, '#ffffff');
    circle(ctx, s * 0.14, s * 0.3, s * 0.09, '#ffffff');
  },
  cake(ctx, s, c) {
    rect(ctx, -s * 0.44, s * 0.02, s * 0.88, s * 0.4, '#fff3e0', 6);
    rect(ctx, -s * 0.44, s * 0.02, s * 0.88, s * 0.16, c, 6);
    rect(ctx, -s * 0.32, -s * 0.3, s * 0.64, s * 0.32, '#fff3e0', 6);
    rect(ctx, -s * 0.32, -s * 0.3, s * 0.64, s * 0.13, c, 6);
    for (const x of [-0.2, 0, 0.2]) circle(ctx, x * s, -s * 0.38, s * 0.075, '#d62828');
    rect(ctx, -s * 0.5, s * 0.42, s, s * 0.07, '#c9ced6', 3);
  },
  hat(ctx, s, c) {
    ellipse(ctx, 0, s * 0.22, s * 0.5, s * 0.13, c);
    shape(ctx, c, () => ctx.arc(0, s * 0.22, s * 0.3, Math.PI, 0));
    rect(ctx, -s * 0.3, s * 0.1, s * 0.6, s * 0.12, INK, 3);
    circle(ctx, s * 0.3, s * 0.02, s * 0.08, '#e9c46a');
  },
  bird(ctx, s, c) {
    ellipse(ctx, -s * 0.05, s * 0.05, s * 0.36, s * 0.26, c, -0.3);
    circle(ctx, s * 0.3, -s * 0.2, s * 0.19, c);
    tri(ctx, s * 0.46, -s * 0.24, s * 0.66, -s * 0.16, s * 0.46, -s * 0.1, '#f4a261');
    tri(ctx, -s * 0.36, -s * 0.05, -s * 0.62, -s * 0.3, -s * 0.5, s * 0.14, c);
    ellipse(ctx, -s * 0.08, s * 0.02, s * 0.22, s * 0.13, '#ffffff', -0.4);
    circle(ctx, s * 0.34, -s * 0.24, s * 0.035, INK);
    line(ctx, -s * 0.05, s * 0.3, -s * 0.05, s * 0.48);
    line(ctx, s * 0.12, s * 0.3, s * 0.12, s * 0.48);
  },
  seagull(ctx, s, c) {
    ellipse(ctx, -s * 0.05, s * 0.08, s * 0.38, s * 0.24, '#ffffff', -0.2);
    circle(ctx, s * 0.32, -s * 0.16, s * 0.18, '#ffffff');
    tri(ctx, s * 0.48, -s * 0.2, s * 0.72, -s * 0.12, s * 0.48, -s * 0.06, '#f4a261');
    ellipse(ctx, -s * 0.1, 0, s * 0.26, s * 0.12, c, -0.5);
    circle(ctx, s * 0.36, -s * 0.2, s * 0.035, INK);
    line(ctx, 0, s * 0.3, 0, s * 0.48, '#f4a261', 4);
    line(ctx, s * 0.16, s * 0.3, s * 0.16, s * 0.48, '#f4a261', 4);
  },
  flowerpot(ctx, s, c) {
    line(ctx, 0, s * 0.05, 0, -s * 0.28, '#2f7d3a', 5);
    ellipse(ctx, -s * 0.16, -s * 0.12, s * 0.14, s * 0.07, '#4e9d4a', -0.6);
    ellipse(ctx, s * 0.16, -s * 0.2, s * 0.14, s * 0.07, '#4e9d4a', 0.6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      circle(ctx, Math.cos(a) * s * 0.16, -s * 0.38 + Math.sin(a) * s * 0.16, s * 0.12, c);
    }
    circle(ctx, 0, -s * 0.38, s * 0.11, '#e9c46a');
    shape(ctx, '#c1663e', () => {
      ctx.moveTo(-s * 0.32, s * 0.05); ctx.lineTo(s * 0.32, s * 0.05);
      ctx.lineTo(s * 0.24, s * 0.48); ctx.lineTo(-s * 0.24, s * 0.48); ctx.closePath();
    });
    rect(ctx, -s * 0.36, -s * 0.02, s * 0.72, s * 0.13, '#a94f2c', 4);
  },
  bell(ctx, s, c) {
    shape(ctx, c, () => {
      ctx.moveTo(-s * 0.34, s * 0.3);
      ctx.quadraticCurveTo(-s * 0.34, -s * 0.3, 0, -s * 0.34);
      ctx.quadraticCurveTo(s * 0.34, -s * 0.3, s * 0.34, s * 0.3);
      ctx.closePath();
    });
    rect(ctx, -s * 0.42, s * 0.28, s * 0.84, s * 0.12, c, 5);
    circle(ctx, 0, -s * 0.42, s * 0.09, INK);
    circle(ctx, 0, s * 0.48, s * 0.1, '#8a5a33');
  },
  basket(ctx, s, c) {
    for (const [x, y] of [[-0.2, -0.28], [0.05, -0.36], [0.26, -0.26]]) circle(ctx, x * s, y * s, s * 0.14, c);
    shape(ctx, '#c98d54', () => {
      ctx.moveTo(-s * 0.46, -s * 0.14); ctx.lineTo(s * 0.46, -s * 0.14);
      ctx.lineTo(s * 0.34, s * 0.44); ctx.lineTo(-s * 0.34, s * 0.44); ctx.closePath();
    });
    for (const x of [-0.28, -0.09, 0.09, 0.28]) line(ctx, x * s, -s * 0.14, x * s * 0.8, s * 0.44, '#8a5a33', 3);
    ctx.beginPath(); ctx.arc(0, -s * 0.14, s * 0.4, Math.PI, 0);
    ctx.lineWidth = 5; ctx.strokeStyle = '#8a5a33'; ctx.stroke();
  },
  apple(ctx, s, c) {
    circle(ctx, -s * 0.16, s * 0.08, s * 0.3, c);
    circle(ctx, s * 0.16, s * 0.08, s * 0.3, c);
    line(ctx, 0, -s * 0.16, s * 0.06, -s * 0.4, '#6e4630', 5);
    ellipse(ctx, s * 0.24, -s * 0.34, s * 0.16, s * 0.08, '#4e9d4a', -0.5);
    ellipse(ctx, -s * 0.2, -s * 0.05, s * 0.08, s * 0.16, '#ffffff', 0.4);
  },
  bottle(ctx, s, c) {
    rect(ctx, -s * 0.11, -s * 0.5, s * 0.22, s * 0.3, c, 4);
    shape(ctx, c, () => {
      ctx.moveTo(-s * 0.11, -s * 0.24);
      ctx.quadraticCurveTo(-s * 0.34, -s * 0.05, -s * 0.34, s * 0.18);
      ctx.lineTo(-s * 0.34, s * 0.46); ctx.lineTo(s * 0.34, s * 0.46);
      ctx.lineTo(s * 0.34, s * 0.18);
      ctx.quadraticCurveTo(s * 0.34, -s * 0.05, s * 0.11, -s * 0.24);
      ctx.closePath();
    });
    rect(ctx, -s * 0.22, s * 0.05, s * 0.44, s * 0.28, '#fdf6e9', 4);
    circle(ctx, 0, s * 0.19, s * 0.08, '#e4572e');
    rect(ctx, -s * 0.13, -s * 0.56, s * 0.26, s * 0.09, '#8a5a33', 3);
  },
  kite(ctx, s, c) {
    tri(ctx, 0, -s * 0.5, s * 0.36, -s * 0.05, 0, -s * 0.05, c);
    tri(ctx, 0, -s * 0.5, -s * 0.36, -s * 0.05, 0, -s * 0.05, '#ffffff');
    tri(ctx, 0, s * 0.48, s * 0.36, -s * 0.05, 0, -s * 0.05, '#ffffff');
    tri(ctx, 0, s * 0.48, -s * 0.36, -s * 0.05, 0, -s * 0.05, c);
    ctx.beginPath(); ctx.moveTo(0, s * 0.48);
    ctx.quadraticCurveTo(s * 0.3, s * 0.62, s * 0.05, s * 0.78);
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  },
  mug(ctx, s, c) {
    rect(ctx, -s * 0.34, -s * 0.34, s * 0.62, s * 0.78, c, 8);
    ctx.beginPath(); ctx.arc(s * 0.4, s * 0.02, s * 0.2, -Math.PI / 2, Math.PI / 2);
    ctx.lineWidth = s * 0.1; ctx.strokeStyle = c; ctx.stroke();
    ellipse(ctx, -s * 0.03, -s * 0.34, s * 0.31, s * 0.09, '#6e4630');
    circle(ctx, -s * 0.03, s * 0.05, s * 0.14, '#ffffff');
  },
  boat(ctx, s, c) {
    line(ctx, 0, -s * 0.52, 0, s * 0.16);
    tri(ctx, s * 0.04, -s * 0.5, s * 0.04, s * 0.1, s * 0.42, s * 0.1, '#ffffff');
    tri(ctx, -s * 0.04, -s * 0.42, -s * 0.04, s * 0.1, -s * 0.34, s * 0.1, c);
    tri(ctx, 0, -s * 0.52, s * 0.22, -s * 0.44, 0, -s * 0.36, '#ef476f');
    shape(ctx, c, () => {
      ctx.moveTo(-s * 0.5, s * 0.16); ctx.lineTo(s * 0.5, s * 0.16);
      ctx.lineTo(s * 0.34, s * 0.46); ctx.lineTo(-s * 0.34, s * 0.46); ctx.closePath();
    });
    rect(ctx, -s * 0.5, s * 0.1, s, s * 0.1, '#8a5a33', 3);
  },
  fish(ctx, s, c) {
    ellipse(ctx, -s * 0.05, 0, s * 0.4, s * 0.24, c);
    tri(ctx, -s * 0.4, 0, -s * 0.68, -s * 0.28, -s * 0.68, s * 0.28, c);
    tri(ctx, -s * 0.05, -s * 0.2, s * 0.12, -s * 0.42, s * 0.2, -s * 0.16, c);
    ellipse(ctx, s * 0.05, s * 0.1, s * 0.16, s * 0.09, '#ffffff', 0.5);
    circle(ctx, s * 0.24, -s * 0.06, s * 0.045, INK);
    ctx.beginPath(); ctx.arc(s * 0.12, 0, s * 0.16, -1.1, 1.1);
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  },
  buoy(ctx, s, c) {
    shape(ctx, c, () => {
      ctx.moveTo(-s * 0.3, s * 0.44); ctx.lineTo(-s * 0.16, -s * 0.3);
      ctx.lineTo(s * 0.16, -s * 0.3); ctx.lineTo(s * 0.3, s * 0.44); ctx.closePath();
    });
    rect(ctx, -s * 0.24, s * 0.02, s * 0.48, s * 0.16, '#ffffff', 3);
    circle(ctx, 0, -s * 0.42, s * 0.11, '#ffd166');
    ellipse(ctx, 0, s * 0.5, s * 0.42, s * 0.08, '#7fd1e8');
  },
  shell(ctx, s, c) {
    shape(ctx, c, () => ctx.arc(0, s * 0.3, s * 0.46, Math.PI, 0));
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      line(ctx, 0, s * 0.3, Math.sin(a) * s * 0.46, s * 0.3 - Math.cos(a) * s * 0.46, '#ffffff', 3);
    }
    ellipse(ctx, 0, s * 0.34, s * 0.2, s * 0.09, '#ffffff');
  },
  starfish(ctx, s, c) {
    shape(ctx, c, () => {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        const r = i % 2 === 0 ? s * 0.5 : s * 0.22;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    });
    dots(ctx, s);
  },
  anchor(ctx, s, c) {
    circle(ctx, 0, -s * 0.4, s * 0.12, 'none');
    line(ctx, 0, -s * 0.28, 0, s * 0.42, c, s * 0.1);
    line(ctx, -s * 0.28, -s * 0.12, s * 0.28, -s * 0.12, c, s * 0.09);
    ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.4, Math.PI * 0.15, Math.PI * 0.85);
    ctx.lineWidth = s * 0.1; ctx.strokeStyle = c; ctx.stroke();
    tri(ctx, -s * 0.42, s * 0.18, -s * 0.2, s * 0.3, -s * 0.44, s * 0.42, c);
    tri(ctx, s * 0.42, s * 0.18, s * 0.2, s * 0.3, s * 0.44, s * 0.42, c);
  },
  clock(ctx, s, c) {
    circle(ctx, 0, 0, s * 0.46, '#fdf6e9');
    circle(ctx, 0, 0, s * 0.46, 'none');
    ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2);
    ctx.lineWidth = s * 0.1; ctx.strokeStyle = c; ctx.stroke();
    line(ctx, 0, 0, 0, -s * 0.3, INK, 5);
    line(ctx, 0, 0, s * 0.24, s * 0.12, INK, 5);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      circle(ctx, Math.cos(a) * s * 0.36, Math.sin(a) * s * 0.36, s * 0.035, INK);
    }
    circle(ctx, 0, 0, s * 0.05, c);
  },
  book(ctx, s, c) {
    rect(ctx, -s * 0.36, -s * 0.46, s * 0.72, s * 0.92, c, 6);
    rect(ctx, -s * 0.36, -s * 0.46, s * 0.14, s * 0.92, INK, 4);
    rect(ctx, -s * 0.1, -s * 0.3, s * 0.34, s * 0.3, '#fdf6e9', 4);
    circle(ctx, s * 0.07, -s * 0.15, s * 0.09, '#e9c46a');
    line(ctx, -s * 0.08, s * 0.14, s * 0.26, s * 0.14, '#ffffff', 4);
    line(ctx, -s * 0.08, s * 0.28, s * 0.26, s * 0.28, '#ffffff', 4);
  },
  bread(ctx, s, c) {
    shape(ctx, c, () => {
      ctx.moveTo(-s * 0.44, s * 0.34);
      ctx.lineTo(-s * 0.44, -s * 0.05);
      ctx.quadraticCurveTo(-s * 0.44, -s * 0.44, 0, -s * 0.44);
      ctx.quadraticCurveTo(s * 0.44, -s * 0.44, s * 0.44, -s * 0.05);
      ctx.lineTo(s * 0.44, s * 0.34); ctx.closePath();
    });
    for (const x of [-0.22, 0, 0.22]) line(ctx, x * s - s * 0.06, -s * 0.26, x * s + s * 0.06, -s * 0.12, '#fff3e0', 5);
  },
  egg(ctx, s, c) {
    ellipse(ctx, 0, s * 0.05, s * 0.32, s * 0.42, '#ffffff');
    circle(ctx, 0, s * 0.12, s * 0.17, c);
    circle(ctx, -s * 0.06, s * 0.05, s * 0.05, '#ffffff');
  },
  sunflower(ctx, s, c) {
    line(ctx, 0, s * 0.5, 0, -s * 0.05, '#2f7d3a', 6);
    ellipse(ctx, -s * 0.18, s * 0.28, s * 0.16, s * 0.08, '#4e9d4a', -0.6);
    ellipse(ctx, s * 0.18, s * 0.38, s * 0.16, s * 0.08, '#4e9d4a', 0.6);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * s * 0.26, -s * 0.28 + Math.sin(a) * s * 0.26,
        s * 0.15, s * 0.08, c, a);
    }
    circle(ctx, 0, -s * 0.28, s * 0.19, '#6e4630');
    dots(ctx, s * 0.5, '#e9c46a');
  },
  butterfly(ctx, s, c) {
    ellipse(ctx, -s * 0.28, -s * 0.18, s * 0.26, s * 0.18, c, -0.6);
    ellipse(ctx, s * 0.28, -s * 0.18, s * 0.26, s * 0.18, c, 0.6);
    ellipse(ctx, -s * 0.24, s * 0.16, s * 0.2, s * 0.14, c, 0.5);
    ellipse(ctx, s * 0.24, s * 0.16, s * 0.2, s * 0.14, c, -0.5);
    ellipse(ctx, 0, 0, s * 0.07, s * 0.34, INK);
    circle(ctx, 0, -s * 0.38, s * 0.09, INK);
    line(ctx, 0, -s * 0.42, -s * 0.2, -s * 0.6, INK, 3);
    line(ctx, 0, -s * 0.42, s * 0.2, -s * 0.6, INK, 3);
    circle(ctx, -s * 0.3, -s * 0.2, s * 0.06, '#ffffff');
    circle(ctx, s * 0.3, -s * 0.2, s * 0.06, '#ffffff');
  },
  bee(ctx, s, c) {
    ellipse(ctx, -s * 0.12, -s * 0.3, s * 0.2, s * 0.11, '#dff3ff', -0.5);
    ellipse(ctx, s * 0.16, -s * 0.32, s * 0.18, s * 0.1, '#dff3ff', 0.5);
    ellipse(ctx, 0, s * 0.05, s * 0.4, s * 0.3, c);
    rect(ctx, -s * 0.22, -s * 0.22, s * 0.14, s * 0.54, INK, 6);
    rect(ctx, s * 0.08, -s * 0.24, s * 0.14, s * 0.58, INK, 6);
    tri(ctx, -s * 0.38, s * 0.05, -s * 0.58, s * 0.12, -s * 0.36, s * 0.2, INK);
    circle(ctx, s * 0.28, -s * 0.05, s * 0.04, INK);
  },
  mushroom(ctx, s, c) {
    rect(ctx, -s * 0.16, -s * 0.02, s * 0.32, s * 0.48, '#fdf6e9', 8);
    shape(ctx, c, () => ctx.arc(0, -s * 0.02, s * 0.48, Math.PI, 0));
    circle(ctx, -s * 0.22, -s * 0.24, s * 0.09, '#ffffff');
    circle(ctx, s * 0.14, -s * 0.34, s * 0.11, '#ffffff');
    circle(ctx, s * 0.32, -s * 0.12, s * 0.07, '#ffffff');
    ellipse(ctx, 0, s * 0.48, s * 0.4, s * 0.07, '#4e9d4a');
  },
  wateringcan(ctx, s, c) {
    rect(ctx, -s * 0.3, -s * 0.2, s * 0.6, s * 0.62, c, 8);
    tri(ctx, -s * 0.3, s * 0.05, -s * 0.62, -s * 0.3, -s * 0.22, s * 0.28, c);
    circle(ctx, -s * 0.6, -s * 0.32, s * 0.11, c);
    ctx.beginPath(); ctx.arc(s * 0.36, s * 0.05, s * 0.2, -Math.PI / 2, Math.PI / 2);
    ctx.lineWidth = s * 0.09; ctx.strokeStyle = c; ctx.stroke();
    rect(ctx, -s * 0.14, -s * 0.36, s * 0.28, s * 0.18, c, 5);
    circle(ctx, 0, s * 0.1, s * 0.12, '#ffffff');
  },
  suitcase(ctx, s, c) {
    rect(ctx, -s * 0.46, -s * 0.28, s * 0.92, s * 0.72, c, 10);
    rect(ctx, -s * 0.46, -s * 0.28, s * 0.92, s * 0.14, INK, 6);
    rect(ctx, -s * 0.16, -s * 0.46, s * 0.32, s * 0.2, 'none', 6);
    ctx.beginPath(); ctx.roundRect(-s * 0.16, -s * 0.46, s * 0.32, s * 0.2, 6);
    ctx.lineWidth = 5; ctx.strokeStyle = '#8a5a33'; ctx.stroke();
    rect(ctx, -s * 0.3, s * 0.02, s * 0.2, s * 0.16, '#ffd166', 3);
    circle(ctx, s * 0.22, s * 0.12, s * 0.1, '#ffffff');
    rect(ctx, -s * 0.36, s * 0.44, s * 0.14, s * 0.1, INK, 3);
    rect(ctx, s * 0.22, s * 0.44, s * 0.14, s * 0.1, INK, 3);
  },
  key(ctx, s, c) {
    circle(ctx, -s * 0.26, -s * 0.1, s * 0.24, 'none');
    ctx.beginPath(); ctx.arc(-s * 0.26, -s * 0.1, s * 0.24, 0, Math.PI * 2);
    ctx.lineWidth = s * 0.11; ctx.strokeStyle = c; ctx.stroke();
    line(ctx, -s * 0.08, s * 0.02, s * 0.44, s * 0.34, c, s * 0.11);
    line(ctx, s * 0.26, s * 0.22, s * 0.34, s * 0.44, c, s * 0.1);
    line(ctx, s * 0.42, s * 0.32, s * 0.52, s * 0.5, c, s * 0.1);
  },
  balloon(ctx, s, c) {
    ellipse(ctx, 0, -s * 0.14, s * 0.34, s * 0.42, c);
    ellipse(ctx, -s * 0.14, -s * 0.3, s * 0.09, s * 0.18, '#ffffff', 0.3);
    tri(ctx, -s * 0.07, s * 0.28, s * 0.07, s * 0.28, 0, s * 0.4, c);
    ctx.beginPath(); ctx.moveTo(0, s * 0.4);
    ctx.quadraticCurveTo(s * 0.18, s * 0.55, -s * 0.05, s * 0.72);
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  },
  pumpkin(ctx, s, c) {
    ellipse(ctx, 0, s * 0.08, s * 0.44, s * 0.36, c);
    ellipse(ctx, 0, s * 0.08, s * 0.26, s * 0.36, c);
    ellipse(ctx, 0, s * 0.08, s * 0.1, s * 0.36, c);
    rect(ctx, -s * 0.06, -s * 0.44, s * 0.14, s * 0.2, '#2f7d3a', 4);
    ellipse(ctx, s * 0.2, -s * 0.36, s * 0.15, s * 0.07, '#4e9d4a', -0.4);
  },
  milk(ctx, s, c) {
    shape(ctx, '#fdf6e9', () => {
      ctx.moveTo(-s * 0.3, s * 0.46); ctx.lineTo(-s * 0.3, -s * 0.14);
      ctx.lineTo(-s * 0.12, -s * 0.4); ctx.lineTo(s * 0.12, -s * 0.4);
      ctx.lineTo(s * 0.3, -s * 0.14); ctx.lineTo(s * 0.3, s * 0.46); ctx.closePath();
    });
    rect(ctx, -s * 0.14, -s * 0.5, s * 0.28, s * 0.12, c, 3);
    rect(ctx, -s * 0.3, s * 0.02, s * 0.6, s * 0.26, c, 3);
    circle(ctx, 0, s * 0.15, s * 0.09, '#ffffff');
  },
};

export function drawObject(ctx, obj) {
  ctx.save();
  ctx.translate(obj.x, obj.y);
  if (obj.flip) ctx.scale(-1, 1);
  // soft standing shadow, identical in both panels
  ctx.beginPath();
  ctx.ellipse(0, obj.size * 0.5, obj.size * 0.36, obj.size * 0.08, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(38,48,74,0.18)';
  ctx.fill();
  (DRAW[obj.kind] || DRAW.jar)(ctx, obj.size, obj.colour);
  if (obj.pattern) dots(ctx, obj.size, 'rgba(38,48,74,0.55)');
  ctx.restore();
}

// ---- backdrops (frozen, identical in both panels) ----
function skyGrad(ctx, w, h, colours) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, colours[0]); g.addColorStop(1, colours[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
function shelfRows(ctx, w, colour, dark) {
  for (const y of [150, 278, 410, 542]) {
    ctx.fillStyle = colour; ctx.fillRect(0, y, w, 14);
    ctx.fillStyle = dark; ctx.fillRect(0, y + 14, w, 5);
  }
}
function bunting(ctx, w, colours) {
  for (let row = 0; row < 2; row++) {
    const y0 = 8 + row * 34;
    ctx.beginPath(); ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(w / 2, y0 + 44, w, y0);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(38,48,74,0.55)'; ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const t = (i + 0.5) / 12;
      const x = t * w;
      const y = y0 + 2 * (1 - t) * t * 44;
      tri(ctx, x - 13, y, x + 13, y, x, y + 26, colours[i % colours.length]);
    }
  }
}

// Background stock: a muted row of jars, bottles, plants and crates
// standing on every shelf behind the play objects, identical in both
// panels and never carrying a difference. It exists so no stretch of
// shelf reads empty at thumbnail size — the gaps between the big
// objects are stocked, the way a real market stall or harbour dock is.
// No ink outline and half strength colour keep it clearly background.
const FILLER_COLOURS = {
  market: ['#c96f4a', '#d9a441', '#7d9b6a', '#b5546e'],
  harbour: ['#4a6b8a', '#8a6a4a', '#5d7d8c', '#a08a5a'],
  kitchen: ['#c98d6a', '#a9714b', '#8a9b6a', '#c96a6a'],
  glasshouse: ['#5d8a5a', '#7da86a', '#c98a5a', '#a86a8a'],
  station: ['#4a548a', '#6a5a8a', '#8a7a4a', '#546a7d'],
  farm: ['#a88a4a', '#7d9b5a', '#c97d4a', '#8a6a4a'],
};
function fillerRows(ctx, world, w) {
  const colours = FILLER_COLOURS[world.backdrop] || FILLER_COLOURS.market;
  ctx.save();
  ctx.globalAlpha = 0.55;
  for (const shelfY of [150, 278, 410, 542]) {
    for (let x = 24, i = 0; x < w; x += 51, i++) {
      const pick = (i * 7 + shelfY) % 4;
      const colour = colours[(i + shelfY / 2) % colours.length | 0];
      const hgt = 36 + ((i * 13 + shelfY) % 18); // 36..53px tall
      ctx.fillStyle = colour;
      if (pick === 0) { // jar with a lid
        ctx.beginPath(); ctx.roundRect(x - 13, shelfY - hgt, 26, hgt, 6); ctx.fill();
        ctx.fillRect(x - 15, shelfY - hgt - 7, 30, 8);
      } else if (pick === 1) { // bottle
        ctx.beginPath(); ctx.roundRect(x - 11, shelfY - hgt * 0.72, 22, hgt * 0.72, 5); ctx.fill();
        ctx.fillRect(x - 5, shelfY - hgt, 10, hgt * 0.34);
      } else if (pick === 2) { // potted plant
        ctx.beginPath();
        ctx.moveTo(x - 14, shelfY - hgt * 0.42); ctx.lineTo(x + 14, shelfY - hgt * 0.42);
        ctx.lineTo(x + 10, shelfY); ctx.lineTo(x - 10, shelfY); ctx.closePath(); ctx.fill();
        for (const [dx, dy, r] of [[-10, -0.62, 11], [0, -0.85, 13], [10, -0.62, 11]]) {
          ctx.beginPath(); ctx.arc(x + dx, shelfY + dy * hgt, r, 0, Math.PI * 2); ctx.fill();
        }
      } else { // crate
        ctx.beginPath(); ctx.roundRect(x - 16, shelfY - hgt * 0.8, 32, hgt * 0.8, 3); ctx.fill();
        ctx.globalAlpha = 0.35; ctx.fillStyle = '#26304a';
        ctx.fillRect(x - 16, shelfY - hgt * 0.52, 32, 4);
        ctx.globalAlpha = 0.55;
      }
    }
  }
  ctx.restore();
  // fairy lights on two swags: the top of the panel glows, never blank
  ctx.save();
  for (let row = 0; row < 2; row++) {
    const y0 = 6 + row * 30;
    ctx.beginPath(); ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(w / 2, y0 + 40, w, y0);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(38,48,74,0.4)'; ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const t = (i + 0.5) / 16;
      const x = t * w;
      const y = y0 + 2 * (1 - t) * t * 40;
      ctx.beginPath(); ctx.arc(x, y + 7, 5, 0, Math.PI * 2);
      ctx.fillStyle = ['#ffd166', '#ff8fa3', '#8fd6c9', '#ffb454'][(i + row) % 4];
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBackdrop(ctx, world, w, h) {
  skyGrad(ctx, w, h, world.sky);
  if (world.backdrop === 'market') {
    // rooftops + awnings + stall counters
    ctx.fillStyle = '#e8a87c';
    for (const [x, bw, bh] of [[-10, 150, 120], [150, 130, 90], [300, 160, 130], [470, 140, 100]]) {
      ctx.fillRect(x, 150 - bh, bw, bh + 60);
      tri(ctx, x - 8, 150 - bh, x + bw / 2, 110 - bh, x + bw + 8, 150 - bh, '#b5542f');
    }
    circle(ctx, 528, 62, 34, '#ffd166');
    for (let i = 0; i < 3; i++) {
      const x = i * 205 - 6;
      for (let sIdx = 0; sIdx < 6; sIdx++) {
        ctx.fillStyle = sIdx % 2 ? '#fdf6e9' : world.accent;
        ctx.beginPath();
        ctx.moveTo(x + sIdx * 34, 118); ctx.lineTo(x + sIdx * 34 + 34, 118);
        ctx.lineTo(x + sIdx * 34 + 28, 152); ctx.lineTo(x + sIdx * 34 + 6, 152);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.fillStyle = world.ground; ctx.fillRect(0, h - 58, w, 58);
    shelfRows(ctx, w, '#8a5a33', '#6e4630');
    bunting(ctx, w, ['#e4572e', '#e9c46a', '#2a9d8f', '#ef476f']);
  } else if (world.backdrop === 'harbour') {
    circle(ctx, 90, 74, 36, '#ffb454');
    ctx.fillStyle = 'rgba(255,240,245,0.85)';
    for (const [x, y] of [[210, 60], [420, 44], [500, 96]]) {
      for (const [dx, r] of [[-34, 20], [0, 28], [36, 21]]) {
        ctx.beginPath(); ctx.arc(x + dx, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillRect(x - 52, y, 104, 16);
    }
    // lighthouse, frozen at the right edge
    rect(ctx, 528, 140, 44, 252, '#fdf6e9', 4);
    rect(ctx, 528, 196, 44, 38, '#d62828', 2);
    rect(ctx, 528, 276, 44, 38, '#d62828', 2);
    rect(ctx, 522, 92, 56, 30, '#26304a', 4);
    circle(ctx, 550, 107, 11, '#ffd166');
    tri(ctx, 518, 92, 550, 62, 582, 92, '#26304a');
    ctx.fillStyle = world.ground; ctx.fillRect(0, 392, w, h - 392);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 30) {
        const y = 418 + r * 42 + Math.sin(x / 46 + r) * 5;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    shelfRows(ctx, w, '#7c5a38', '#5d4226');
  } else if (world.backdrop === 'kitchen') {
    ctx.strokeStyle = 'rgba(169,113,75,0.35)'; ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // window with curtains, frozen top-left
    rect(ctx, 26, 22, 150, 150, '#bfe3f2', 6);
    line(ctx, 101, 22, 101, 172, '#6e4630', 6);
    line(ctx, 26, 97, 176, 97, '#6e4630', 6);
    circle(ctx, 62, 58, 17, '#ffd166');
    tri(ctx, 26, 22, 66, 22, 26, 110, world.accent);
    tri(ctx, 176, 22, 136, 22, 176, 110, world.accent);
    ctx.fillStyle = world.ground; ctx.fillRect(0, h - 46, w, 46);
    shelfRows(ctx, w, '#a9714b', '#7c5228');
    bunting(ctx, w, ['#c94f4f', '#e9c46a', '#7fb069']);
  } else if (world.backdrop === 'glasshouse') {
    ctx.strokeStyle = 'rgba(47,93,58,0.55)'; ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(w / 2, h + 160, 240 + i * 110, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    for (const x of [60, 180, 300, 420, 540]) line(ctx, x, 0, x, h, 'rgba(47,93,58,0.35)', 4);
    circle(ctx, 520, 66, 32, '#ffd166');
    ctx.fillStyle = world.ground; ctx.fillRect(0, h - 52, w, 52);
    for (let x = 10; x < w; x += 46) tri(ctx, x, h - 52, x + 12, h - 82, x + 24, h - 52, '#3e6b3a');
    shelfRows(ctx, w, '#6e8f5a', '#4c6b35');
  } else if (world.backdrop === 'station') {
    // great arch + stars + train silhouette along the bottom
    ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(w / 2, 330, 290, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, 330, 240, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const [x, y, r] of [[70, 50, 3], [180, 30, 2], [300, 64, 3], [430, 36, 2], [540, 70, 3], [120, 110, 2], [480, 120, 2]]) {
      circle(ctx, x, y, r, '#ffffff');
    }
    circle(ctx, 528, 58, 26, '#f4f1de');
    circle(ctx, 516, 50, 22, world.sky[0]);
    ctx.fillStyle = '#1b2142'; ctx.fillRect(0, h - 96, w, 96);
    rect(ctx, 30, h - 150, 540, 62, '#2b3468', 14);
    for (let i = 0; i < 7; i++) rect(ctx, 56 + i * 74, h - 136, 48, 34, '#ffd166', 6);
    circle(ctx, 110, h - 78, 17, '#11162e');
    circle(ctx, 300, h - 78, 17, '#11162e');
    circle(ctx, 490, h - 78, 17, '#11162e');
    shelfRows(ctx, w, '#454e85', '#33395e');
  } else { // farm
    circle(ctx, 84, 70, 38, '#ffd166');
    ctx.fillStyle = '#a8c686';
    ctx.beginPath(); ctx.ellipse(120, 300, 300, 130, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#8fb573';
    ctx.beginPath(); ctx.ellipse(500, 320, 300, 140, 0, Math.PI, 0); ctx.fill();
    // barn, frozen right
    rect(ctx, 452, 128, 128, 112, '#b5542f', 4);
    tri(ctx, 442, 128, 516, 76, 590, 128, '#7a3b2e');
    rect(ctx, 492, 176, 48, 64, '#7a3b2e', 3);
    line(ctx, 492, 176, 540, 240, '#fdf6e9', 4);
    line(ctx, 540, 176, 492, 240, '#fdf6e9', 4);
    rect(ctx, 500, 132, 32, 30, '#fdf6e9', 3);
    ctx.fillStyle = world.ground; ctx.fillRect(0, h - 120, w, 120);
    ctx.strokeStyle = 'rgba(76,107,53,0.6)'; ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(i * 120 - 60, h);
      ctx.lineTo(240 + i * 40, h - 120); ctx.stroke();
    }
    // fence
    for (let x = 16; x < w; x += 64) rect(ctx, x, 300, 10, 72, '#8a5a33', 3);
    rect(ctx, 0, 318, w, 9, '#a9714b', 3);
    rect(ctx, 0, 348, w, 9, '#a9714b', 3);
    shelfRows(ctx, w, '#8a5a33', '#6e4630');
  }
  fillerRows(ctx, world, w);
}
