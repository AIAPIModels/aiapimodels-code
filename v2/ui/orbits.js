(() => {
  const canvas = document.querySelector("#orbits");
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const tau = 2 * Math.PI;
  const count = 32;
  const { sin, cos } = Math;
  let raf = 0,
    elapsed = 0,
    last = 0;
  const tracks = Array.from({ length: count }, (_, i) => ({
    u: i / (count - 1),
    i,
  }));
  const lights = [2, 6, 10, 14, 18, 22, 26, 30];
  function halo(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,115,98,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function point({ a, b, rx, ry }, angle) {
    const x = rx * cos(angle),
      y = ry * sin(angle);
    return [x * a - y * b, x * b + y * a];
  }
  function draw(time) {
    const scale = Math.min(devicePixelRatio, 2);
    const w = Math.round(canvas.clientWidth * scale),
      h = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(w / 383, 0, 0, h / 566, 0, 0);
    ctx.clearRect(0, 0, 383, 566);
    ctx.translate(192, 246);
    ctx.globalCompositeOperation = "lighter";
    const t = (time * tau) / 24;
    halo(0, 0, 152 + 14 * sin(t * 5), "rgba(0,155,106,.18)");
    for (const track of tracks) {
      const { u, i } = track;
      const angle =
        -0.97 +
        0.76 * u +
        0.19 * sin(2 * t - 3.6 * u) +
        0.085 * cos(t * 3 + 4 * u);
      const rx = (track.rx = 100 + 174 * u + 7 * sin(4 * t - 4 * u));
      const ry = (track.ry = 90 + 68 * u + 5 * cos(4 * t - 5 * u));
      track.a = cos(angle);
      track.b = sin(angle);
      const phase = 3 * t - u * 2.1;
      const [x, y] = point(track, phase);
      const gradient = ctx.createLinearGradient(-x, -y, x, y);
      const pulse = 0.5 + 0.5 * cos(5 * t - 9 * u);
      gradient.addColorStop(0, "#27cfba");
      gradient.addColorStop(0.24, "#028b7c");
      gradient.addColorStop(0.48, "#065246");
      gradient.addColorStop(0.79, "#09bc85");
      gradient.addColorStop(1, "#92ffdd");
      ctx.globalAlpha = (0.32 + 0.39 * pulse) * (1 - 0.48 * u);
      ctx.lineWidth = 0.75 + 0.42 * pulse;
      ctx.strokeStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, angle, 0, tau);
      ctx.stroke();
    }
    ctx.lineCap = "round";
    lights.forEach((index, j) => {
      const track = tracks[index];
      const dir = j % 3 === 1 ? -1 : 1;
      const theta = j * 2.4 + dir * (3 + (j % 4)) * t;
      const [x, y] = point(track, theta);
      const bright = 0.6 + 0.4 * cos(t * 5 + j * 1.7);
      ctx.globalAlpha = 1;
      halo(x, y, 16 + 9 * bright, "rgba(0,255,178,.34)");
      halo(x, y, 5, "rgba(91,255,240,.8)");
      for (let k = 0; k < 26; k++) {
        const v = 1 - k / 26;
        ctx.globalAlpha = v * v * (0.55 + 0.45 * bright);
        ctx.strokeStyle = j % 3 === 1 ? "#59daff" : "#79ffcd";
        ctx.lineWidth = 0.45 + v * 1.15;
        ctx.beginPath();
        ctx.moveTo(...point(track, theta - dir * k * 0.038));
        ctx.lineTo(...point(track, theta - dir * (k + 1) * 0.038));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#eafffb";
      ctx.beginPath();
      ctx.arc(x, y, 1.25 + bright * 0.62, 0, tau);
      ctx.fill();
    });
    for (let i = 0; i < 46; i++) {
      const [x, y] = point(
        tracks[(i * 13) % count],
        i * 2.39 + t * (1 + (i % 3)),
      );
      ctx.globalAlpha =
        0.22 + 0.6 * Math.pow(0.5 + 0.5 * sin(i * 3.8 + t * 8), 3);
      ctx.fillStyle = "#70ffce";
      ctx.beginPath();
      ctx.arc(x, y, 0.5 + (i % 4) * 0.22, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function frame(now) {
    if (!last) last = now;
    if (now - last >= 1000 / 60 - 1) {
      elapsed += Math.min(65, now - last);
      last = now;
      draw(elapsed / 1000);
    }
    raf = requestAnimationFrame(frame);
  }
  function restart() {
    cancelAnimationFrame(raf);
    last = 0;
    if (document.hidden) return;
    draw(elapsed / 1000);
    if (!reduced.matches) raf = requestAnimationFrame(frame);
  }
  reduced.addEventListener("change", restart);
  document.addEventListener("visibilitychange", restart);
  restart();
})();
