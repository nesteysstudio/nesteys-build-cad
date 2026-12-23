/* ==========================================================================
   Nesteys Build CAD — Векторный рендер плана мебели (только 2D-Чертёж)
   Типы: desk, table, chair, sofa, bench, counter, shelf, server,
   podium, plant, bed, toilet, sink, kitchen, car
   ========================================================================== */

(function () {
  window.NesteysCAD = window.NesteysCAD || {};

  const TYPES_RU = {
    desk: "Рабочий стол",
    table: "Стол",
    chair: "Кресло / стул",
    sofa: "Диван",
    bench: "Скамья",
    counter: "Стойка / ресепшн",
    shelf: "Шкаф / стеллаж",
    server: "Серверная стойка",
    podium: "Трибуна",
    plant: "Растение",
    bed: "Кровать",
    toilet: "Унитаз",
    sink: "Раковина",
    kitchen: "Кухонный блок",
    car: "Автомобиль"
  };

  function getLabel(item) {
    if (!item) return "";
    return item.label || TYPES_RU[item.type] || item.type;
  }

  function findAt(items, cx, cz) {
    if (!Array.isArray(items) || items.length === 0) return null;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (cx >= it.x && cx < it.x + it.w && cz >= it.z && cz < it.z + it.d) {
        return it;
      }
    }
    return null;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  // Все символы рисуются в локальных координатах [-lw/2 .. +lw/2, -ld/2 .. +ld/2],
  // где «перед / направление взгляда dir» — вверх (-Y).
  function drawSymbol(ctx, type, lw, ld, cell, strokeW, isLight) {
    const hw = lw / 2;
    const hd = ld / 2;
    const pad = Math.min(lw, ld) * 0.08;
    const ix = -hw + pad;
    const iy = -hd + pad;
    const iw = lw - pad * 2;
    const id = ld - pad * 2;

    let stroke = isLight ? "#0369A1" : "#7DD3FC";
    let fill = isLight ? "rgba(2, 132, 199, 0.12)" : "rgba(56, 189, 248, 0.13)";

    if (type === "plant") {
      stroke = isLight ? "#15803D" : "#4ADE80";
      fill = isLight ? "rgba(22, 163, 74, 0.18)" : "rgba(74, 222, 128, 0.20)";
    } else if (type === "car") {
      stroke = isLight ? "#334155" : "#CBD5E1";
      fill = isLight ? "rgba(100, 116, 139, 0.16)" : "rgba(148, 163, 184, 0.14)";
    } else if (type === "toilet" || type === "sink") {
      stroke = isLight ? "#475569" : "#E2E8F0";
      fill = isLight ? "rgba(148, 163, 184, 0.18)" : "rgba(226, 232, 240, 0.14)";
    } else if (type === "podium") {
      stroke = isLight ? "#B45309" : "#FFC400";
      fill = isLight ? "rgba(245, 158, 11, 0.18)" : "rgba(255, 196, 0, 0.16)";
    }

    ctx.strokeStyle = stroke;
    ctx.fillStyle = fill;
    ctx.lineWidth = strokeW;

    if (type === "plant") {
      const r = Math.min(iw, id) * 0.44;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
      }
      ctx.stroke();
      return;
    }

    if (type === "chair") {
      const backH = id * 0.24;
      drawRoundedRect(ctx, ix, iy, iw, id, cell * 0.12);
      ctx.fill();
      ctx.stroke();
      // Спинка на задней стороне (+Y)
      ctx.fillStyle = stroke;
      ctx.fillRect(ix + iw * 0.1, iy + id - backH, iw * 0.8, backH * 0.72);
      return;
    }

    if (type === "desk") {
      const deskH = id * 0.68;
      // Столешница (передняя часть к -Y)
      ctx.fillRect(ix, iy, iw, deskH);
      ctx.strokeRect(ix, iy, iw, deskH);
      // Монитор ближе к переднему краю
      const monW = Math.min(iw * 0.42, cell * 0.85);
      ctx.beginPath();
      ctx.moveTo(-monW / 2, iy + deskH * 0.28);
      ctx.lineTo(monW / 2, iy + deskH * 0.28);
      ctx.stroke();
      // Стул со стороны сидящего (+Y)
      const chR = Math.min(iw * 0.22, id * 0.22, cell * 0.32);
      ctx.beginPath();
      ctx.arc(0, iy + deskH + chR * 0.65, chR, 0, Math.PI);
      ctx.stroke();
      return;
    }

    if (type === "table") {
      const inset = Math.min(cell * 0.18, Math.min(iw, id) * 0.16);
      const tx = ix + inset;
      const ty = iy + inset;
      const tw = Math.max(2, iw - inset * 2);
      const td = Math.max(2, id - inset * 2);
      ctx.fillRect(tx, ty, tw, td);
      ctx.strokeRect(tx, ty, tw, td);

      // Стулья вдоль длинных сторон
      const seatsX = Math.max(1, Math.floor(tw / Math.max(cell * 0.9, 6)));
      const sw = Math.min(cell * 0.42, (tw / seatsX) * 0.58);
      const sh = Math.max(1.5, inset * 0.8);
      for (let i = 0; i < seatsX; i++) {
        const cx = tx + ((i + 0.5) * tw) / seatsX;
        ctx.strokeRect(cx - sw / 2, ty - sh, sw, sh);
        ctx.strokeRect(cx - sw / 2, ty + td, sw, sh);
      }
      if (td >= cell * 1.4) {
        const endW = Math.min(cell * 0.42, td * 0.45);
        ctx.strokeRect(tx - sh, -endW / 2, sh, endW);
        ctx.strokeRect(tx + tw, -endW / 2, sh, endW);
      }
      return;
    }

    if (type === "sofa") {
      const backH = Math.min(id * 0.30, cell * 0.30);
      const armW = Math.min(iw * 0.14, cell * 0.24);
      drawRoundedRect(ctx, ix, iy, iw, id, cell * 0.1);
      ctx.fill();
      ctx.stroke();
      // Спинка и подлокотники
      ctx.strokeRect(ix, iy + id - backH, iw, backH);
      ctx.strokeRect(ix, iy, armW, id - backH);
      ctx.strokeRect(ix + iw - armW, iy, armW, id - backH);
      // Стыки подушек
      const cushions = Math.max(2, Math.round((iw - armW * 2) / Math.max(cell * 0.9, 6)));
      const innerW = iw - armW * 2;
      ctx.beginPath();
      for (let i = 1; i < cushions; i++) {
        const cx = ix + armW + (innerW * i) / cushions;
        ctx.moveTo(cx, iy);
        ctx.lineTo(cx, iy + id - backH);
      }
      ctx.stroke();
      return;
    }

    if (type === "bench") {
      ctx.fillRect(ix, iy, iw, id);
      ctx.strokeRect(ix, iy, iw, id);
      ctx.beginPath();
      ctx.moveTo(ix, iy + id * 0.35);
      ctx.lineTo(ix + iw, iy + id * 0.35);
      ctx.moveTo(ix, iy + id * 0.68);
      ctx.lineTo(ix + iw, iy + id * 0.68);
      ctx.stroke();
      return;
    }

    if (type === "counter") {
      ctx.fillRect(ix, iy, iw, id);
      ctx.strokeRect(ix, iy, iw, id);
      // Выделенная фасадная кромка со стороны посетителей (-Y)
      ctx.fillStyle = stroke;
      ctx.fillRect(ix, iy, iw, Math.max(1.5, id * 0.18));
      return;
    }

    if (type === "shelf") {
      ctx.fillRect(ix, iy, iw, id);
      ctx.strokeRect(ix, iy, iw, id);
      // Диагональ шкафа + линия фасада
      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.lineTo(ix + iw, iy + id);
      ctx.moveTo(ix + iw, iy);
      ctx.lineTo(ix, iy + id);
      ctx.stroke();
      return;
    }

    if (type === "server") {
      ctx.fillStyle = isLight ? "rgba(2, 132, 199, 0.18)" : "rgba(56, 189, 248, 0.22)";
      ctx.fillRect(ix, iy, iw, id);
      ctx.strokeRect(ix, iy, iw, id);
      ctx.beginPath();
      ctx.moveTo(ix + iw * 0.15, iy + id * 0.35);
      ctx.lineTo(ix + iw * 0.85, iy + id * 0.35);
      ctx.moveTo(ix + iw * 0.15, iy + id * 0.65);
      ctx.lineTo(ix + iw * 0.85, iy + id * 0.65);
      ctx.stroke();
      // Индикатор работы на лицевой стороне (-Y)
      ctx.fillStyle = isLight ? "#15803D" : "#4ADE80";
      ctx.fillRect(ix + iw * 0.18, iy + id * 0.12, Math.max(1.5, iw * 0.14), Math.max(1.5, id * 0.12));
      return;
    }

    if (type === "podium") {
      ctx.beginPath();
      ctx.moveTo(ix + iw * 0.1, iy);
      ctx.lineTo(ix + iw * 0.9, iy);
      ctx.lineTo(ix + iw, iy + id);
      ctx.lineTo(ix, iy + id);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = stroke;
      ctx.beginPath();
      ctx.arc(0, iy + id * 0.32, Math.max(1.5, Math.min(iw, id) * 0.12), 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (type === "bed") {
      drawRoundedRect(ctx, ix, iy, iw, id, cell * 0.08);
      ctx.fill();
      ctx.stroke();
      // Подушка(и) в изголовье (+Y) и отворот одеяла
      const pilH = id * 0.24;
      const twoPillows = iw >= cell * 1.45;
      if (twoPillows) {
        const pw = (iw - pad * 3) / 2;
        ctx.strokeRect(ix + pad, iy + id - pilH - pad * 0.5, pw, pilH);
        ctx.strokeRect(ix + iw - pad - pw, iy + id - pilH - pad * 0.5, pw, pilH);
      } else {
        ctx.strokeRect(ix + iw * 0.14, iy + id - pilH - pad * 0.5, iw * 0.72, pilH);
      }
      ctx.beginPath();
      ctx.moveTo(ix, iy + id * 0.55);
      ctx.lineTo(ix + iw, iy + id * 0.55);
      ctx.stroke();
      return;
    }

    if (type === "toilet") {
      const tankH = id * 0.30;
      ctx.fillRect(ix + iw * 0.12, iy + id - tankH, iw * 0.76, tankH);
      ctx.strokeRect(ix + iw * 0.12, iy + id - tankH, iw * 0.76, tankH);
      ctx.beginPath();
      ctx.ellipse(0, iy + (id - tankH) * 0.52, iw * 0.32, (id - tankH) * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (type === "sink") {
      ctx.fillRect(ix, iy, iw, id);
      ctx.strokeRect(ix, iy, iw, id);
      ctx.beginPath();
      ctx.ellipse(0, iy + id * 0.45, iw * 0.34, id * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, iy + id * 0.92);
      ctx.lineTo(0, iy + id * 0.66);
      ctx.stroke();
      return;
    }

    if (type === "kitchen") {
      ctx.fillRect(ix, iy, iw, id);
      ctx.strokeRect(ix, iy, iw, id);
      // 4 конфорки слева + мойка справа (если ширина >= 2)
      const r = Math.min(id * 0.13, iw * 0.09);
      const bx = ix + Math.min(iw * 0.25, id * 0.5);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(bx + sx * r * 1.45, sy * r * 1.45, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      if (iw >= id * 1.5) {
        const sx = ix + iw * 0.62;
        ctx.strokeRect(sx, iy + id * 0.18, iw * 0.30, id * 0.64);
      }
      return;
    }

    if (type === "car") {
      drawRoundedRect(ctx, ix + iw * 0.06, iy + id * 0.03, iw * 0.88, id * 0.94, Math.min(iw, id) * 0.22);
      ctx.fill();
      ctx.stroke();
      // Лобовое и заднее стекло
      ctx.strokeRect(ix + iw * 0.16, iy + id * 0.26, iw * 0.68, id * 0.16);
      ctx.strokeRect(ix + iw * 0.18, iy + id * 0.66, iw * 0.64, id * 0.12);
      // Фары на переднем бампере (-Y)
      ctx.fillStyle = isLight ? "#B45309" : "#FFC400";
      ctx.fillRect(ix + iw * 0.16, iy + id * 0.04, iw * 0.18, Math.max(1.5, id * 0.05));
      ctx.fillRect(ix + iw * 0.66, iy + id * 0.04, iw * 0.18, Math.max(1.5, id * 0.05));
      return;
    }

    // Запасной вариант для неизвестного типа
    ctx.fillRect(ix, iy, iw, id);
    ctx.strokeRect(ix, iy, iw, id);
  }

  function draw(ctx, items, ox, oy, cell, opts = {}) {
    if (!Array.isArray(items) || items.length === 0 || cell < 2.5) return;
    const { viewBounds = null, uiScale = 1 } = opts;
    const isLight = opts.isLight !== undefined
      ? Boolean(opts.isLight)
      : (window.NesteysTheme ? window.NesteysTheme.get() === "light" : true);
    const strokeW = Math.max(0.8, Math.min(1.8, cell * 0.065)) * uiScale;

    ctx.save();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const px = ox + it.x * cell;
      const py = oy + it.z * cell;
      const pw = it.w * cell;
      const pd = it.d * cell;

      if (viewBounds) {
        if (px + pw < viewBounds.left || px > viewBounds.right || py + pd < viewBounds.top || py > viewBounds.bottom) {
          continue;
        }
      }

      if (cell < 6) {
        ctx.fillStyle = it.type === "plant"
          ? (isLight ? "rgba(22, 163, 74, 0.22)" : "rgba(74, 222, 128, 0.25)")
          : (isLight ? "rgba(2, 132, 199, 0.16)" : "rgba(56, 189, 248, 0.18)");
        ctx.strokeStyle = it.type === "plant"
          ? (isLight ? "#15803D" : "#4ADE80")
          : (isLight ? "rgba(3, 105, 161, 0.75)" : "rgba(125, 211, 252, 0.65)");
        ctx.lineWidth = 0.8 * uiScale;
        ctx.fillRect(px + 0.5, py + 0.5, Math.max(1, pw - 1), Math.max(1, pd - 1));
        ctx.strokeRect(px + 0.5, py + 0.5, Math.max(1, pw - 1), Math.max(1, pd - 1));
        continue;
      }

      const dir = it.dir || "north";
      let rot = 0;
      let lw = pw;
      let ld = pd;
      if (dir === "south") {
        rot = Math.PI;
      } else if (dir === "east") {
        rot = Math.PI / 2;
        lw = pd;
        ld = pw;
      } else if (dir === "west") {
        rot = -Math.PI / 2;
        lw = pd;
        ld = pw;
      }

      ctx.save();
      ctx.translate(px + pw / 2, py + pd / 2);
      if (rot !== 0) ctx.rotate(rot);
      drawSymbol(ctx, it.type, lw, ld, cell, strokeW, isLight);
      ctx.restore();
    }
    ctx.restore();
  }

  window.NesteysCAD.furniture2d = {
    TYPES_RU,
    getLabel,
    findAt,
    draw
  };
})();