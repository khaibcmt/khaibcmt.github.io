/* omr.js — Động cơ chấm trắc nghiệm QM 2025 (thuần JS, dùng chung trình duyệt + Node)
   UMD: window.OMR trong trình duyệt, module.exports trong Node.
   Toạ độ ô (bubble) chuẩn hoá theo tứ giác 4 mốc góc:
     TL=(0,0) TR=(1,0) BL=(0,1) BR=(1,1), r = bán kính / chiều rộng tứ giác.
*/
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.OMR = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }

  /* ---------- Ngưỡng Otsu trên mảng giá trị 0..255 (hoặc 0..1 nếu scale=255) ---------- */
  function otsuThreshold(hist, total) {
    var sum = 0, i;
    for (i = 0; i < 256; i++) sum += i * hist[i];
    var sumB = 0, wB = 0, maxVar = -1, thresh = 127;
    for (i = 0; i < 256; i++) {
      wB += hist[i];
      if (!wB) continue;
      var wF = total - wB;
      if (!wF) break;
      sumB += i * hist[i];
      var mB = sumB / wB, mF = (sum - sumB) / wF;
      var between = wB * wF * (mB - mF) * (mB - mF);
      if (between > maxVar) { maxVar = between; thresh = i; }
    }
    return thresh;
  }

  /* ---------- Xoay ảnh xám 90/180 độ (phiếu ngang cầm dọc khi chấm) ---------- */
  // deg: 90 = xoay thuận chiều kim đồng hồ, -90 = ngược chiều, 180, 0.
  function rotateGray(gray, w, h, deg) {
    deg = ((deg % 360) + 360) % 360;
    if (!deg) return { gray: gray, w: w, h: h };
    var W = deg === 180 ? w : h, H = deg === 180 ? h : w;
    var out = new Uint8ClampedArray(W * H);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var nx, ny;
        if (deg === 90) { nx = h - 1 - y; ny = x; }
        else if (deg === 270) { nx = y; ny = w - 1 - x; }
        else { nx = w - 1 - x; ny = h - 1 - y; }
        out[ny * W + nx] = gray[y * w + x];
      }
    }
    return { gray: out, w: W, h: H };
  }

  /* ---------- Tìm 4 ô vuông đen ở 4 góc ---------- */
  // opts: {aspect: tỉ lệ rộng/cao tứ giác kỳ vọng, zones:{tl:{x0,x1,y0,y1},...} vùng tìm từng góc (0..1)}
  function findMarkers(gray, w, h, opts) {
    opts = opts || {};
    if (!gray || !w || !h || gray.length < w * h) return null;
    // Thu nhỏ để dò nhanh, toạ độ trả về theo ảnh gốc
    var scale = 1, W = w, H = h, img = gray;
    var maxDim = Math.max(w, h);
    if (maxDim > 1400) {
      scale = 1400 / maxDim;
      W = Math.max(2, Math.round(w * scale));
      H = Math.max(2, Math.round(h * scale));
      img = new Uint8ClampedArray(W * H);
      for (var y = 0; y < H; y++) {
        var sy = Math.min(h - 1, Math.floor(y / scale));
        for (var x = 0; x < W; x++) {
          var sx = Math.min(w - 1, Math.floor(x / scale));
          img[y * W + x] = gray[sy * w + sx];
        }
      }
    }
    var hist = new Float64Array(256), i;
    for (i = 0; i < W * H; i++) hist[img[i]]++;
    var thr = otsuThreshold(hist, W * H);
    // Ảnh toàn trắng / toàn đen: không có mốc
    if (hist[255] === W * H || hist[0] === W * H) return null;
    thr = clamp(thr, 40, 210);

    var visited = new Uint8Array(W * H);
    var stack = new Int32Array(W * H);
    var candidates = [];
    var minSide = Math.max(7, Math.min(W, H) * 0.012);
    var maxSide = Math.max(W, H) * 0.22;

    for (var start = 0; start < W * H; start++) {
      if (visited[start] || img[start] > thr) continue;
      // Flood fill thành phần liên thông tối
      var sp = 0;
      stack[sp++] = start;
      visited[start] = 1;
      var area = 0, sumX = 0, sumY = 0;
      var minX = W, maxX = 0, minY = H, maxY = 0;
      while (sp > 0) {
        var p = stack[--sp];
        var px = p % W, py = (p / W) | 0;
        area++; sumX += px; sumY += py;
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
        // 4-neighbour
        if (px > 0) { var q1 = p - 1; if (!visited[q1] && img[q1] <= thr) { visited[q1] = 1; stack[sp++] = q1; } }
        if (px < W - 1) { var q2 = p + 1; if (!visited[q2] && img[q2] <= thr) { visited[q2] = 1; stack[sp++] = q2; } }
        if (py > 0) { var q3 = p - W; if (!visited[q3] && img[q3] <= thr) { visited[q3] = 1; stack[sp++] = q3; } }
        if (py < H - 1) { var q4 = p + W; if (!visited[q4] && img[q4] <= thr) { visited[q4] = 1; stack[sp++] = q4; } }
        if (area > W * H * 0.25) break; // vùng tối khổng lồ, không phải mốc
      }
      var bw = maxX - minX + 1, bh = maxY - minY + 1;
      if (bw < minSide || bh < minSide || bw > maxSide || bh > maxSide) continue;
      var aspect = bw / bh;
      if (aspect < 0.58 || aspect > 1.72) continue;
      var fillRatio = area / (bw * bh);
      if (fillRatio < 0.72) continue; // mốc góc là ô vuông đặc; ô tròn tô đậm/chữ thường kém đặc hơn
      candidates.push({
        cx: sumX / area, cy: sumY / area, area: area, bw: bw, bh: bh, fillRatio: fillRatio
      });
    }
    if (candidates.length < 4) return null;

    // Mỗi góc: chọn ứng viên đặc, lớn (mốc góc lớn hơn hẳn mốc khối/ô tô), gần góc.
    var corners = [
      { key: 'tl', cx: 0, cy: 0 },
      { key: 'tr', cx: W, cy: 0 },
      { key: 'bl', cx: 0, cy: H },
      { key: 'br', cx: W, cy: H }
    ];
    var diag = Math.sqrt(W * W + H * H);
    var picked = {}, used = [];
    var maxArea = Math.max.apply(null, candidates.map(function (c) { return c.area; }));

    for (var ci = 0; ci < corners.length; ci++) {
      var corner = corners[ci], best = null, bestScore = -Infinity;
      var zone = opts.zones && opts.zones[corner.key];
      for (var k = 0; k < candidates.length; k++) {
        var c = candidates[k];
        if (used.indexOf(c) >= 0) continue;
        if (zone) {
          if (c.cx < zone.x0 * W || c.cx > zone.x1 * W || c.cy < zone.y0 * H || c.cy > zone.y1 * H) continue;
        } else {
          if (corner.key === 'tl' && !(c.cx < W * 0.55 && c.cy < H * 0.55)) continue;
          if (corner.key === 'tr' && !(c.cx > W * 0.45 && c.cy < H * 0.55)) continue;
          if (corner.key === 'bl' && !(c.cx < W * 0.55 && c.cy > H * 0.45)) continue;
          if (corner.key === 'br' && !(c.cx > W * 0.45 && c.cy > H * 0.45)) continue;
        }
        var d = Math.sqrt((c.cx - corner.cx) * (c.cx - corner.cx) + (c.cy - corner.cy) * (c.cy - corner.cy)) / diag;
        var sizeScore = Math.sqrt(c.area / Math.max(1, maxArea)); // mốc góc là ô vuông lớn nhất phiếu
        var squareScore = 1 - Math.min(1, Math.abs(Math.log(c.bw / c.bh)));
        var score = (1 - d) * 1.6 + c.fillRatio * 1.2 + sizeScore * 1.6 + squareScore * 0.5;
        if (score > bestScore) { bestScore = score; best = c; }
      }
      if (!best) return null;
      picked[corner.key] = best;
      used.push(best);
    }
    // Kiểm hình học: 4 mốc phải đồng đều cỡ/đặc, tứ giác đúng tỉ lệ mẫu trong sai số phối cảnh.
    function pt(c) { return { x: c.cx, y: c.cy }; }
    var quadW = (dist(pt(picked.tl), pt(picked.tr)) + dist(pt(picked.bl), pt(picked.br))) / 2;
    var quadH = (dist(pt(picked.tl), pt(picked.bl)) + dist(pt(picked.tr), pt(picked.br))) / 2;
    if (quadW < W * 0.35 || quadH < H * 0.3) return null;
    var pAreas = corners.map(function (cn) { return picked[cn.key].area; });
    var areaRatio = Math.max.apply(null, pAreas) / Math.max(1, Math.min.apply(null, pAreas));
    if (areaRatio > 2.1) return null; // 1 góc bắt nhầm vật nhỏ (vd góc khung hướng dẫn) -> từ chối
    var minFill = Math.min.apply(null, corners.map(function (cn) { return picked[cn.key].fillRatio; }));
    if (minFill < 0.72) return null;
    var sideRatio = corners.map(function (cn) {
      var c = picked[cn.key]; return ((c.bw + c.bh) / 2) / Math.max(1, quadW);
    });
    var minSideRatio = Math.min.apply(null, sideRatio), maxSideRatio = Math.max.apply(null, sideRatio);
    if (minSideRatio < 0.011 || maxSideRatio > 0.075) return null;
    var quadAspect = quadW / Math.max(1, quadH);
    var aspectDev = opts.aspect ? Math.abs(Math.log(quadAspect / opts.aspect)) : 0;
    if (opts.aspect && aspectDev > 0.42) return null;
    // Cạnh đối diện không lệch quá mức (phiếu nghiêng vừa phải vẫn qua)
    var topW = dist(pt(picked.tl), pt(picked.tr)), botW = dist(pt(picked.bl), pt(picked.br));
    var leftH = dist(pt(picked.tl), pt(picked.bl)), rightH = dist(pt(picked.tr), pt(picked.br));
    if (Math.max(topW, botW) / Math.max(1, Math.min(topW, botW)) > 1.55) return null;
    if (Math.max(leftH, rightH) / Math.max(1, Math.min(leftH, rightH)) > 1.55) return null;

    function toOrig(c) { return { x: c.cx / scale, y: c.cy / scale }; }
    var quad = { tl: toOrig(picked.tl), tr: toOrig(picked.tr), bl: toOrig(picked.bl), br: toOrig(picked.br) };
    quad.markers = {};
    corners.forEach(function (cn) {
      var c = picked[cn.key];
      quad.markers[cn.key] = {
        side: ((c.bw + c.bh) / 2) / scale, fill: c.fillRatio, area: c.area / (scale * scale)
      };
    });
    quad.quality = {
      areaRatio: areaRatio, minFill: minFill, minSideRatio: minSideRatio,
      maxSideRatio: maxSideRatio, quadAspect: quadAspect, aspectDev: aspectDev
    };
    return quad;
  }

  /* ---------- Homography ---------- */
  // src4, dst4: mảng 4 điểm {x,y} tương ứng theo cùng thứ tự.
  // Trả hàm map(x,y)->{x,y} kèm ma trận h[9] (h[8]=1).
  function homography(src4, dst4) {
    var A = [], b = [], i;
    for (i = 0; i < 4; i++) {
      var s = src4[i], d = dst4[i];
      A.push([s.x, s.y, 1, 0, 0, 0, -d.x * s.x, -d.x * s.y]); b.push(d.x);
      A.push([0, 0, 0, s.x, s.y, 1, -d.y * s.x, -d.y * s.y]); b.push(d.y);
    }
    // Khử Gauss với chọn pivot
    var n = 8;
    for (i = 0; i < n; i++) {
      var piv = i, best = Math.abs(A[i][i]);
      for (var r = i + 1; r < n; r++) {
        if (Math.abs(A[r][i]) > best) { best = Math.abs(A[r][i]); piv = r; }
      }
      if (best < 1e-12) throw new Error('Không tính được phép nắn phối cảnh (4 mốc suy biến).');
      if (piv !== i) {
        var tmpA = A[i]; A[i] = A[piv]; A[piv] = tmpA;
        var tmpB = b[i]; b[i] = b[piv]; b[piv] = tmpB;
      }
      for (var r2 = i + 1; r2 < n; r2++) {
        var f = A[r2][i] / A[i][i];
        for (var c = i; c < n; c++) A[r2][c] -= f * A[i][c];
        b[r2] -= f * b[i];
      }
    }
    var h = new Array(8);
    for (i = n - 1; i >= 0; i--) {
      var sum = b[i];
      for (var c2 = i + 1; c2 < n; c2++) sum -= A[i][c2] * h[c2];
      h[i] = sum / A[i][i];
    }
    var H = [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
    var map = function (x, y) {
      var den = H[6] * x + H[7] * y + 1;
      return { x: (H[0] * x + H[1] * y + H[2]) / den, y: (H[3] * x + H[4] * y + H[5]) / den };
    };
    map.h = H;
    return map;
  }

  function sampleBilinear(gray, w, h, x, y) {
    if (x < 0 || y < 0 || x > w - 1 || y > h - 1) return 255;
    var x0 = Math.floor(x), y0 = Math.floor(y);
    var x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
    var fx = x - x0, fy = y - y0;
    var v00 = gray[y0 * w + x0], v10 = gray[y0 * w + x1];
    var v01 = gray[y1 * w + x0], v11 = gray[y1 * w + x1];
    return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
  }

  // quad: {tl,tr,bl,br} toạ độ pixel trong ảnh gốc
  function warpGray(gray, w, h, quad, outW, outH) {
    var dst = [
      { x: 0, y: 0 }, { x: outW - 1, y: 0 },
      { x: outW - 1, y: outH - 1 }, { x: 0, y: outH - 1 }
    ];
    var src = [quad.tl, quad.tr, quad.br, quad.bl];
    var inv = homography(dst, src); // lưới chuẩn -> ảnh gốc
    var out = new Uint8ClampedArray(outW * outH);
    for (var y = 0; y < outH; y++) {
      for (var x = 0; x < outW; x++) {
        var p = inv(x, y);
        out[y * outW + x] = sampleBilinear(gray, w, h, p.x, p.y);
      }
    }
    return out;
  }

  /* ---------- Đo độ đậm 1 ô trên ảnh đã nắn ---------- */
  function measureBubble(gray, W, H, cx, cy, rPx) {
    var coreR = Math.max(1.5, rPx * 0.55);
    var ringIn = rPx * 1.18, ringOut = rPx * 1.65;
    var coreSum = 0, coreN = 0, ringSum = 0, ringN = 0;
    var x0 = Math.max(0, Math.floor(cx - ringOut)), x1 = Math.min(W - 1, Math.ceil(cx + ringOut));
    var y0 = Math.max(0, Math.floor(cy - ringOut)), y1 = Math.min(H - 1, Math.ceil(cy + ringOut));
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        var dx = x - cx, dy = y - cy;
        var d = Math.sqrt(dx * dx + dy * dy);
        var darkness = (255 - gray[y * W + x]) / 255;
        if (d <= coreR) { coreSum += darkness; coreN++; }
        else if (d >= ringIn && d <= ringOut) { ringSum += darkness; ringN++; }
      }
    }
    var core = coreN ? coreSum / coreN : 0;
    var ring = ringN ? ringSum / ringN : 0;
    // Trừ nền vòng quanh: giấy ngả / bóng đổ không bị tính là tô
    return clamp(core - ring * 0.85, 0, 1);
  }

  function groupKey(b) {
    if (b.f === 'p1') return 'p1|' + b.q;
    return b.f + '|' + b.q + '|' + (b.f === 'p2' || b.f === 'p3' ? b.sub : '');
    // code/sbd: mỗi vị trí chữ số 1 nhóm; p2: mỗi ý 1 nhóm; p3: mỗi cột 1 nhóm
  }


  function percentileOf(gray, p) {
    var hist = new Float64Array(256), i;
    for (i = 0; i < gray.length; i++) hist[gray[i]]++;
    var need = gray.length * p, acc = 0;
    for (i = 0; i < 256; i++) { acc += hist[i]; if (acc >= need) return i; }
    return 255;
  }
  // Độ khớp viền ô: lấy mẫu trên vòng tròn viền ô, chuẩn hoá theo giấy/mực.
  // Nắn đúng thì viền in nằm đúng vòng mẫu -> điểm cao; cảnh không phải phiếu -> thấp.
  function outlineScore(gray, W, H, bubbles, dx, dy, paper, ink, cap) {
    var step = Math.max(1, Math.floor(bubbles.length / (cap || 160)));
    var sum = 0, n = 0, range = Math.max(40, paper - ink);
    for (var i = 0; i < bubbles.length; i += step) {
      var b = bubbles[i];
      var cx = b.x * (W - 1) + dx, cy = b.y * (H - 1) + dy, r = Math.max(2, b.r * W);
      for (var a = 0; a < 12; a++) {
        var ang = a * Math.PI / 6;
        var v = sampleBilinear(gray, W, H, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
        sum += clamp((paper - v) / range, 0, 1); n++;
      }
    }
    return n ? sum / n : 0;
  }
  // Độ khớp mốc đen nhỏ theo khối tại vị trí kỳ vọng trong mẫu.
  function blockMarkerScore(gray, W, H, markers, dx, dy, paper, ink) {
    if (!markers || !markers.length) return null;
    var range = Math.max(40, paper - ink), sum = 0;
    markers.forEach(function (m) {
      var cx = m.x * (W - 1) + dx, cy = m.y * (H - 1) + dy;
      var rad = Math.max(2, (m.s || 0.013) * W * 0.32);
      var acc = 0, n = 0;
      for (var y = Math.floor(cy - rad); y <= cy + rad; y += 2) {
        for (var x = Math.floor(cx - rad); x <= cx + rad; x += 2) {
          acc += clamp((paper - sampleBilinear(gray, W, H, x, y)) / range, 0, 1); n++;
        }
      }
      sum += n ? acc / n : 0;
    });
    return sum / markers.length;
  }

  /* ---------- Đọc 1 phiếu ---------- */
  function readSheet(gray, w, h, template, opts) {
    opts = opts || {};
    if (!template || !Array.isArray(template.bubbles) || !template.bubbles.length) {
      return { ok: false, error: 'Mẫu phiếu chưa có dữ liệu hiệu chuẩn (templates.js).', flags: ['no-template'] };
    }
    var quad = opts.quad || findMarkers(gray, w, h, { aspect: template.aspect, zones: opts.zones });
    if (!quad) {
      return { ok: false, error: 'Chưa thấy đủ 4 ô vuông đen ở 4 góc phiếu.', flags: ['no-markers'] };
    }
    var aspect = template.aspect;
    if (!aspect || !(aspect > 0)) {
      var qw = (dist(quad.tl, quad.tr) + dist(quad.bl, quad.br)) / 2;
      var qh = (dist(quad.tl, quad.bl) + dist(quad.tr, quad.br)) / 2;
      aspect = qw / Math.max(1, qh);
    }
    var outW = opts.outW || 1200;
    var outH = Math.max(50, Math.round(outW / aspect));
    var warpedGray = warpGray(gray, w, h, quad, outW, outH);

    var max = template.max || {};
    var n1 = opts.n1 != null ? opts.n1 : (max.p1 || 0);
    var n2 = opts.n2 != null ? opts.n2 : (max.p2 || 0);
    var n3 = opts.n3 != null ? opts.n3 : (max.p3 || 0);

    function relevant(b) {
      if (b.f === 'p1') return b.q >= 1 && b.q <= n1;
      if (b.f === 'p2') return b.q >= 1 && b.q <= n2;
      if (b.f === 'p3') return b.q >= 1 && b.q <= n3;
      return true; // code / sbd luôn đọc
    }

    // Chuẩn hoá tương phản theo giấy/mực của chính phiếu: phiếu photocopy ngả xám,
    // bút chì nhạt vẫn đạt ngưỡng như phiếu trắng mực đen.
    var paper = percentileOf(warpedGray, 0.92);
    var ink = percentileOf(warpedGray, 0.02);
    var contrastFactor = clamp(Math.pow(255 / Math.max(120, paper), 1.6), 1, 1.9); // giấy ngả xám (photocopy) mới tăng, giấy trắng giữ nguyên để ô tô mờ vẫn bị gắn cờ

    // Tinh chỉnh lệch cục bộ: dịch toàn phiếu theo mốc khối + viền ô,
    // rồi dịch riêng từng khối (mã đề/SBD/Phần I/II/III) theo viền ô của khối.
    var relBubbles = template.bubbles.filter(relevant);
    var bestShift = { dx: 0, dy: 0 }, bestShiftScore = -Infinity;
    for (var sdx = -8; sdx <= 8; sdx += 2) {
      for (var sdy = -8; sdy <= 8; sdy += 2) {
        var bm = blockMarkerScore(warpedGray, outW, outH, template.blockMarkers, sdx, sdy, paper, ink);
        var sc = outlineScore(warpedGray, outW, outH, relBubbles, sdx, sdy, paper, ink, 140) +
          (bm == null ? 0 : bm * 0.8) - (Math.abs(sdx) + Math.abs(sdy)) * 0.0015;
        if (sc > bestShiftScore) { bestShiftScore = sc; bestShift = { dx: sdx, dy: sdy }; }
      }
    }
    var fieldShift = {};
    ['code', 'sbd', 'p1', 'p2', 'p3'].forEach(function (f) {
      var fb = relBubbles.filter(function (b) { return b.f === f; });
      if (fb.length < 8) { fieldShift[f] = { dx: 0, dy: 0 }; return; }
      var bb = { dx: 0, dy: 0 }, bs = -Infinity;
      for (var dx2 = -5; dx2 <= 5; dx2 += 2) {
        for (var dy2 = -5; dy2 <= 5; dy2 += 2) {
          var s2 = outlineScore(warpedGray, outW, outH, fb, bestShift.dx + dx2, bestShift.dy + dy2, paper, ink, 120) -
            (Math.abs(dx2) + Math.abs(dy2)) * 0.0015;
          if (s2 > bs) { bs = s2; bb = { dx: dx2, dy: dy2 }; }
        }
      }
      fieldShift[f] = bb;
    });
    var outline = outlineScore(warpedGray, outW, outH, relBubbles, bestShift.dx, bestShift.dy, paper, ink, 220);
    var blockScore = blockMarkerScore(warpedGray, outW, outH, template.blockMarkers, bestShift.dx, bestShift.dy, paper, ink);

    var bubbles = relBubbles.map(function (b) {
      var fs = fieldShift[b.f] || { dx: 0, dy: 0 };
      var cx = b.x * (outW - 1) + bestShift.dx + fs.dx;
      var cy = b.y * (outH - 1) + bestShift.dy + fs.dy;
      var rPx = Math.max(2, b.r * outW);
      return {
        f: b.f, q: b.q, sub: b.sub, val: b.val, x: b.x, y: b.y, r: b.r,
        fill: clamp(measureBubble(warpedGray, outW, outH, cx, cy, rPx) * contrastFactor, 0, 1),
        state: 'blank'
      };
    });

    // Ngưỡng thích ứng: Otsu trên phân bố độ đậm, kẹp trong vùng an toàn
    var hist = new Float64Array(256);
    bubbles.forEach(function (b) { hist[clamp(Math.round(b.fill * 255), 0, 255)]++; });
    var otsu = otsuThreshold(hist, bubbles.length) / 255;
    // Sàn 0.40: ô tô mờ (bút chì nhạt) không bao giờ tự thành "tô rõ" dù Otsu kéo thấp
    var clearT = clamp(otsu, 0.40, 0.58);
    var faintT = Math.min(0.16, clearT * 0.45);
    if (opts.clearT != null) clearT = opts.clearT;
    if (opts.faintT != null) faintT = opts.faintT;

    // Gom nhóm lựa chọn
    var groups = {};
    bubbles.forEach(function (b) {
      var k = groupKey(b);
      (groups[k] = groups[k] || []).push(b);
    });

    var groupResult = {}; // key -> {choice, suggested, flags:[]}
    Object.keys(groups).forEach(function (k) {
      var arr = groups[k].slice().sort(function (a, b) { return b.fill - a.fill; });
      var top = arr[0], second = arr[1] || { fill: 0 };
      var res = { choice: null, suggested: null, flags: [] };
      if (top.fill < faintT) {
        arr.forEach(function (b) { b.state = 'blank'; });
      } else if (top.fill >= clearT && second.fill < clearT && (second.fill < faintT || top.fill - second.fill >= 0.22)) {
        top.state = 'marked';
        res.choice = top.val;
        res.suggested = top.val;
        arr.slice(1).forEach(function (b) { b.state = b.fill >= faintT ? 'faint' : 'blank'; });
        if (second.fill >= faintT) res.flags.push('faint-other');
      } else if (second.fill >= faintT && top.fill - second.fill < 0.22) {
        // Hai ô cùng đậm / gần bằng nhau: phạm quy, không chấm lặng lẽ
        res.flags.push('multi');
        res.suggested = top.val;
        arr.forEach(function (b) { b.state = b.fill >= faintT ? 'multi' : 'blank'; });
      } else {
        // Ô đậm nhất chỉ ở vùng mờ
        res.flags.push('faint');
        res.suggested = top.val;
        arr.forEach(function (b) { b.state = b === top ? 'faint' : (b.fill >= faintT ? 'faint' : 'blank'); });
      }
      groupResult[k] = res;
    });

    function scoresFor(f, q, subFilter) {
      return bubbles
        .filter(function (b) { return b.f === f && b.q === q && (subFilter == null || b.sub === subFilter); })
        .sort(function (a, b) { return a.sub - b.sub; })
        .map(function (b) { return Math.round(b.fill * 1000) / 1000; });
    }

    var allFlags = [];
    function collect(prefix, flags) {
      flags.forEach(function (fl) { allFlags.push(prefix + ':' + fl); });
    }

    // Mã đề + SBD
    function readDigits(f, digits) {
      var out = '', arr = [];
      var count = digits || 0;
      if (!count) {
        bubbles.forEach(function (b) { if (b.f === f && b.q > count) count = b.q; });
      }
      for (var q = 1; q <= count; q++) {
        var gr = groupResult[f + '|' + q + '|'] || { choice: null, flags: [] };
        arr.push(gr.choice);
        out += gr.choice == null ? '?' : String(gr.choice);
        collect(f + q, gr.flags);
      }
      return { text: count ? out : '', digits: arr };
    }
    var codeR = readDigits('code', template.codeDigits || 0);
    var sbdR = readDigits('sbd', template.sbdDigits || 0);

    var p1 = [];
    for (var q1 = 1; q1 <= n1; q1++) {
      var g1 = groupResult['p1|' + q1] || { choice: null, suggested: null, flags: [] };
      p1.push({ choice: g1.choice, suggested: g1.suggested, flags: g1.flags.slice(), scores: scoresFor('p1', q1, null) });
      collect('p1-' + q1, g1.flags);
    }
    var p2 = [];
    for (var q2 = 1; q2 <= n2; q2++) {
      var answers = [], flags2 = [], suggested2 = [];
      for (var sub2 = 0; sub2 < 4; sub2++) {
        var g2 = groupResult['p2|' + q2 + '|' + sub2] || { choice: null, suggested: null, flags: [] };
        answers.push(g2.choice);
        suggested2.push(g2.suggested);
        g2.flags.forEach(function (fl) { flags2.push(String.fromCharCode(97 + sub2) + ':' + fl); });
        collect('p2-' + q2 + String.fromCharCode(97 + sub2), g2.flags);
      }
      p2.push({ answers: answers, suggested: suggested2, flags: flags2 });
    }
    var p3 = [];
    for (var q3 = 1; q3 <= n3; q3++) {
      var cols = [], flags3 = [], suggested3 = [];
      for (var col = 0; col < 4; col++) {
        var g3 = groupResult['p3|' + q3 + '|' + col] || { choice: null, suggested: null, flags: [] };
        cols.push(g3.choice);
        suggested3.push(g3.suggested);
        g3.flags.forEach(function (fl) { flags3.push('col' + (col + 1) + ':' + fl); });
        collect('p3-' + q3 + '-col' + (col + 1), g3.flags);
      }
      // Ghép chuỗi: bỏ cột trống ở cuối; cột trống ở giữa / nghi ngờ hiện '?'
      var last = cols.length - 1;
      while (last >= 0 && cols[last] == null && !flags3.length) last--;
      var text = '';
      for (var ci2 = 0; ci2 <= last; ci2++) text += cols[ci2] == null ? '?' : cols[ci2];
      if (flags3.length && text.indexOf('?') < 0) {
        // Có cờ nhưng mọi cột đã có lựa chọn (vd faint-other): giữ nguyên văn
      }
      p3.push({ text: text, cols: cols, suggested: suggested3, flags: flags3 });
    }

    // ---- Cổng chất lượng: đủ tin cậy mới tự lưu, không biến cảnh lạ thành phiếu ----
    var answerGroups = 0, answeredGroups = 0;
    p1.forEach(function (x) { answerGroups++; if (x.choice) answeredGroups++; });
    p2.forEach(function (x) { x.answers.forEach(function (a) { answerGroups++; if (a) answeredGroups++; }); });
    if (!n1 && !n2) p3.forEach(function (x) { answerGroups++; if (x.text) answeredGroups++; });
    var markedRatio = answerGroups ? answeredGroups / answerGroups : 0;
    var codeOk = !(template.codeDigits > 0) || /^\d+$/.test(codeR.text);
    var quadAspect2 = (dist(quad.tl, quad.tr) + dist(quad.bl, quad.br)) /
      Math.max(1, dist(quad.tl, quad.bl) + dist(quad.tr, quad.br));
    var aspectDev2 = template.aspect ? Math.abs(Math.log(quadAspect2 / template.aspect)) : 0;
    var reasons = [];
    if (!opts.quad && !quad.markers) reasons.push('no-markers');
    if (quad.quality && quad.quality.areaRatio > 2.1) reasons.push('marker-size');
    if (aspectDev2 > 0.42) reasons.push('aspect');
    if (outline < 0.20) reasons.push('outline');
    if (blockScore != null && blockScore < 0.42) reasons.push('block-markers');
    if (!codeOk) reasons.push('code');
    if (markedRatio < 0.30) reasons.push('few-answers');
    if (allFlags.length > Math.max(14, answerGroups * 0.55)) reasons.push('many-flags');
    var quality = {
      pass: reasons.length === 0, reasons: reasons,
      outline: Math.round(outline * 1000) / 1000,
      blockMarkers: blockScore == null ? null : Math.round(blockScore * 1000) / 1000,
      markedRatio: Math.round(markedRatio * 1000) / 1000,
      codeOk: codeOk, aspectDev: Math.round(aspectDev2 * 1000) / 1000,
      paper: paper, ink: ink, contrastFactor: Math.round(contrastFactor * 100) / 100,
      shift: bestShift, fieldShift: fieldShift, manualQuad: !!opts.quad
    };

    return {
      ok: true,
      quality: quality,
      quad: quad,
      sbd: sbdR.text, sbdDigits: sbdR.digits,
      code: codeR.text, codeDigits: codeR.digits,
      p1: p1, p2: p2, p3: p3,
      flags: allFlags,
      thresholds: { clear: clearT, faint: faintT, otsu: otsu },
      bubbleStates: bubbles,
      warped: { gray: warpedGray, w: outW, h: outH }
    };
  }


  /* ---------- Đọc tự động theo hướng chấm của mẫu ----------
     Mẫu ngang: phiếu cầm dọc, mã đề lên trên -> ảnh cần xoay 90 độ về hệ mẫu;
     thử cả 2 chiều xoay + không xoay, chọn chiều qua cổng chất lượng/điểm cao nhất.
     Mẫu dọc A4: để thẳng, thử thêm xoay 180 phòng đưa ngược. */
  function readScore(r) {
    if (!r || !r.ok) return -100;
    var q = r.quality || {};
    return (q.pass ? 100 : 0) + (q.codeOk ? 25 : 0) + (q.outline || 0) * 40 +
      (q.blockMarkers || 0) * 25 + (q.markedRatio || 0) * 20 - (r.flags ? r.flags.length : 0) * 0.4;
  }
  function readSheetAuto(gray, w, h, template, opts) {
    opts = opts || {};
    if (opts.quad) {
      var direct = readSheet(gray, w, h, template, opts);
      direct.rotation = 0;
      return direct;
    }
    var landscape = template.orientation === 'landscape' || (template.aspect || 1) > 1.15;
    var rotations = opts.rotations || (landscape ? [-90, 90, 0] : [0, 180]);
    var best = null, bestScore = -Infinity;
    for (var i = 0; i < rotations.length; i++) {
      var rot = rotateGray(gray, w, h, rotations[i]);
      var r = readSheet(rot.gray, rot.w, rot.h, template, opts);
      r.rotation = rotations[i];
      var sc = readScore(r);
      if (sc > bestScore) { bestScore = sc; best = r; }
      if (r.ok && r.quality && r.quality.pass && r.quality.codeOk) return r;
    }
    return best;
  }

  /* ---------- Vân tay phiếu + chống lưu trùng ---------- */
  function fingerprint(read) {
    if (!read) return '';
    var p1 = (read.p1 || []).map(function (x) { return x.choice || x.suggested || '-'; }).join('');
    var p2 = (read.p2 || []).map(function (x) {
      return x.answers.map(function (a, i) { return a || x.suggested[i] || '-'; }).join('');
    }).join('');
    var p3 = (read.p3 || []).map(function (x) { return x.text || '-'; }).join(';');
    return [read.code || '', read.sbd || '', p1, p2, p3].join('|');
  }
  function isDuplicate(read, prevFingerprint, prevAt, now, windowMs) {
    if (!read || !prevFingerprint) return false;
    if (fingerprint(read) !== prevFingerprint) return false;
    return (now - prevAt) <= (windowMs || 120000);
  }

  /* ---------- Chấm điểm ---------- */
  function parseNumberVN(v) {
    if (v == null) return null;
    var s = String(v).trim().replace(/\s+/g, '').replace(',', '.');
    if (s === '' || s === '-' || s === '.' || s === '-.') return null;
    if (!/^-?\d*(\.\d*)?$/.test(s)) return null;
    var num = Number(s);
    return isFinite(num) ? num : null;
  }

  function scoreSheet(read, key, config) {
    config = config || {};
    if (!read) return { ok: false, error: 'Chưa có kết quả đọc phiếu.' };
    if (!key) return { ok: false, error: 'Chưa có đáp án cho mã đề này.', pending: true };
    var n1 = config.n1 != null ? config.n1 : (key.p1 ? key.p1.length : 0);
    var n2 = config.n2 != null ? config.n2 : (key.p2 ? key.p2.length : 0);
    var n3 = config.n3 != null ? config.n3 : (key.p3 ? key.p3.length : 0);
    var scoreP1 = config.scoreP1 != null ? config.scoreP1 : 0.25;
    var scoreP3 = config.scoreP3 != null ? config.scoreP3 : 0.5;
    var byCorrect = config.scoreP2ByCorrect || [0, 0.1, 0.25, 0.5, 1];
    var essay = config.essay != null ? config.essay : (read.essayScore || 0);

    var detail1 = [], correct1 = 0, score1 = 0;
    for (var i = 0; i < n1; i++) {
      var choice = read.p1 && read.p1[i] ? read.p1[i].choice : null;
      var expected = key.p1 ? key.p1[i] : null;
      var ok1 = choice != null && expected != null && String(choice).toUpperCase() === String(expected).toUpperCase();
      if (ok1) { correct1++; score1 += scoreP1; }
      detail1.push({
        q: i + 1, choice: choice, expected: expected, correct: ok1,
        blank: choice == null, flags: read.p1 && read.p1[i] ? read.p1[i].flags : []
      });
    }

    var detail2 = [], score2 = 0, correctIdeas2 = 0;
    for (var j = 0; j < n2; j++) {
      var answers = read.p2 && read.p2[j] ? read.p2[j].answers : [null, null, null, null];
      var exp2 = key.p2 && key.p2[j] ? key.p2[j] : [];
      var correctCount = 0, ideaDetail = [];
      for (var s = 0; s < 4; s++) {
        var a = answers[s], e = exp2[s];
        var okIdea = a != null && e != null && String(a).toUpperCase() === String(e).toUpperCase();
        if (okIdea) correctCount++;
        ideaDetail.push({ sub: s, choice: a, expected: e, correct: okIdea });
      }
      var sc = byCorrect[clamp(correctCount, 0, byCorrect.length - 1)] || 0;
      score2 += sc;
      correctIdeas2 += correctCount;
      detail2.push({
        q: j + 1, answers: answers.slice(), expected: exp2.slice(),
        correctCount: correctCount, score: sc, ideas: ideaDetail,
        flags: read.p2 && read.p2[j] ? read.p2[j].flags : []
      });
    }

    var detail3 = [], correct3 = 0, score3 = 0;
    for (var k = 0; k < n3; k++) {
      var text = read.p3 && read.p3[k] ? read.p3[k].text : '';
      var exp3 = key.p3 ? key.p3[k] : null;
      var gotNum = parseNumberVN(text);
      var expNum = parseNumberVN(exp3);
      var ok3 = gotNum != null && expNum != null && Math.abs(gotNum - expNum) < 1e-9;
      if (ok3) { correct3++; score3 += scoreP3; }
      detail3.push({
        q: k + 1, text: text, expected: exp3, correct: ok3,
        blank: !String(text || '').trim(),
        flags: read.p3 && read.p3[k] ? read.p3[k].flags : []
      });
    }

    function r4(v) { return Math.round(v * 10000) / 10000; }
    var total = r4(score1 + score2 + score3 + (Number(essay) || 0));
    return {
      ok: true,
      scoreP1: r4(score1), scoreP2: r4(score2), scoreP3: r4(score3),
      essay: Number(essay) || 0, total: total,
      correctP1: correct1, correctIdeasP2: correctIdeas2, correctP3: correct3,
      n1: n1, n2: n2, n3: n3,
      detailP1: detail1, detailP2: detail2, detailP3: detail3,
      flags: read.flags || []
    };
  }

  /* ---------- Đọc payload QR QM2025 ---------- */
  // Định dạng: [[mã, ...P1 (n1), ...P2 (n2*4 ý D/S), ...P3 (n3 số)], ...]
  function parseQmQr(text, n1, n2, n3) {
    if (n1 == null || n2 == null || n3 == null) {
      throw new Error('Thiếu số câu từng phần (n1, n2, n3) để cắt payload QR.');
    }
    n1 = Number(n1); n2 = Number(n2); n3 = Number(n3);
    if (!(n1 >= 0) || !(n2 >= 0) || !(n3 >= 0)) throw new Error('Số câu từng phần không hợp lệ.');
    var data;
    try {
      data = JSON.parse(String(text || '').trim());
    } catch (e) {
      throw new Error('Payload QR không phải JSON hợp lệ. Hãy dán đúng nội dung QR của Tronde.');
    }
    if (!Array.isArray(data) || !data.length) {
      throw new Error('Payload QR rỗng hoặc không phải mảng đáp án QM2025.');
    }
    // Một hàng phẳng [mã, ...] -> coi như 1 mã đề
    var rows = Array.isArray(data[0]) ? data : [data];
    var expectedLen = 1 + n1 + n2 * 4 + n3;
    return rows.map(function (row, idx) {
      if (!Array.isArray(row)) throw new Error('Hàng đáp án thứ ' + (idx + 1) + ' trong QR không phải mảng.');
      if (row.length !== expectedLen) {
        throw new Error('Mã đề thứ ' + (idx + 1) + ' trong QR có ' + row.length +
          ' mục, cần đúng ' + expectedLen + ' (1 mã + ' + n1 + ' câu Phần I + ' +
          (n2 * 4) + ' ý Phần II + ' + n3 + ' câu Phần III). Kiểm tra lại số câu từng phần.');
      }
      var code = String(row[0]).trim();
      if (!code) throw new Error('Mã đề thứ ' + (idx + 1) + ' trong QR bị trống.');
      var pos = 1, p1 = [], p2 = [], p3 = [], i, j;
      for (i = 0; i < n1; i++, pos++) {
        var v1 = String(row[pos]).trim().toUpperCase();
        if (['A', 'B', 'C', 'D'].indexOf(v1) < 0) {
          throw new Error('Đáp án Phần I câu ' + (i + 1) + ' (mã ' + code + ') là "' + row[pos] + '", phải là A/B/C/D.');
        }
        p1.push(v1);
      }
      for (i = 0; i < n2; i++) {
        var ideas = [];
        for (j = 0; j < 4; j++, pos++) {
          var v2 = String(row[pos]).trim().toUpperCase();
          if (v2 === 'Đ') v2 = 'D';
          if (v2 !== 'D' && v2 !== 'S') {
            throw new Error('Đáp án Phần II câu ' + (i + 1) + ' ý ' + String.fromCharCode(97 + j) +
              ' (mã ' + code + ') là "' + row[pos] + '", phải là D (Đúng) hoặc S (Sai).');
          }
          ideas.push(v2);
        }
        p2.push(ideas);
      }
      for (i = 0; i < n3; i++, pos++) {
        var raw = row[pos];
        var num = parseNumberVN(raw);
        if (num == null) {
          throw new Error('Đáp án Phần III câu ' + (i + 1) + ' (mã ' + code + ') là "' + raw + '", không phải số.');
        }
        p3.push(String(raw).trim().replace('.', ','));
      }
      return { code: code, p1: p1, p2: p2, p3: p3 };
    });
  }

  return {
    findMarkers: findMarkers,
    rotateGray: rotateGray,
    readSheetAuto: readSheetAuto,
    fingerprint: fingerprint,
    isDuplicate: isDuplicate,
    homography: homography,
    warpGray: warpGray,
    readSheet: readSheet,
    scoreSheet: scoreSheet,
    parseQmQr: parseQmQr,
    parseNumberVN: parseNumberVN,
    _measureBubble: measureBubble,
    _otsu: otsuThreshold
  };
});
