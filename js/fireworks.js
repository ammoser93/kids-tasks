(function () {
  'use strict';

  /**
   * Joyful storybook-palette on-screen fireworks celebration for kids.
   * Plays when every enabled task in the active routine is checked off.
   * Respects prefers-reduced-motion and plays a gentle optional chime.
   */

  var rafId = null;
  var burstTimer = null;
  var stopTimer = null;
  var particles = [];
  var activeCanvas = null;

  var COLORS = [
    '#E4B45C', // warm gold
    '#D97B59', // coral terracotta
    '#6DA889', // soft sage
    '#6B9AC4', // twilight sky blue
    '#C484A6', // soft plum rose
    '#F2D27A', // starlight yellow
  ];

  function playChime() {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      var ctx = new AudioCtx();
      var notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      var now = ctx.currentTime;
      notes.forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.001, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.11 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.11 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.6);
      });
      setTimeout(function () {
        if (ctx && ctx.close) ctx.close().catch(function () {});
      }, 1500);
    } catch (e) {
      // Audio playback blocked or unavailable — ignore silently
    }
  }

  function playCheckPop() {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      var ctx = new AudioCtx();
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
      setTimeout(function () {
        if (ctx && ctx.close) ctx.close().catch(function () {});
      }, 300);
    } catch (e) {
      // ignore
    }
  }

  function spawnBurst(width, height) {
    var cx = width * (0.18 + Math.random() * 0.64);
    var cy = height * (0.16 + Math.random() * 0.42);
    var baseColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    var count = 34 + Math.floor(Math.random() * 18);

    for (var i = 0; i < count; i++) {
      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      var speed = 2.0 + Math.random() * 4.8;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        radius: 2.2 + Math.random() * 2.8,
        color: Math.random() < 0.72 ? baseColor : COLORS[Math.floor(Math.random() * COLORS.length)],
        alpha: 1,
        decay: 0.011 + Math.random() * 0.012,
        gravity: 0.065,
        star: Math.random() < 0.35,
      });
    }
  }

  function drawStar(ctx, x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var a1 = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      var px = x + Math.cos(a1) * r * 1.6;
      var py = y + Math.sin(a1) * r * 1.6;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (burstTimer) {
      clearInterval(burstTimer);
      burstTimer = null;
    }
    if (stopTimer) {
      clearTimeout(stopTimer);
      stopTimer = null;
    }
    particles = [];
    if (activeCanvas) {
      var ctx = activeCanvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, activeCanvas.width, activeCanvas.height);
      activeCanvas.hidden = true;
    }
  }

  function launch(options) {
    options = options || {};
    if (options.sound !== false) {
      playChime();
    }

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    var canvas = document.getElementById('fireworks-canvas');
    if (!canvas) return;
    activeCanvas = canvas;
    stop();

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = window.innerWidth;
    var height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    canvas.hidden = false;

    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // Launch initial trio of bursts
    spawnBurst(width, height);
    setTimeout(function () { if (activeCanvas && !activeCanvas.hidden) spawnBurst(width, height); }, 240);
    setTimeout(function () { if (activeCanvas && !activeCanvas.hidden) spawnBurst(width, height); }, 520);

    var burstsRemaining = 7;
    burstTimer = setInterval(function () {
      if (burstsRemaining <= 0) {
        clearInterval(burstTimer);
        burstTimer = null;
        return;
      }
      spawnBurst(width, height);
      burstsRemaining--;
    }, 540);

    function frame() {
      ctx.clearRect(0, 0, width, height);
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + p.gravity;
        p.alpha -= p.decay;
        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.fillStyle = p.color;
        if (p.star) {
          drawStar(ctx, p.x, p.y, p.radius);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0 || burstTimer) {
        rafId = requestAnimationFrame(frame);
      } else {
        stop();
      }
    }

    rafId = requestAnimationFrame(frame);
    stopTimer = setTimeout(stop, 6500);
  }

  window.KidsFireworks = {
    launch: launch,
    stop: stop,
    playCheckPop: playCheckPop,
  };
})();
