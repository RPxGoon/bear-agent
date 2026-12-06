import { useEffect, useRef } from "react";

/**
 * The welcome screen's moving background: motes drifting along a slowly turning flow field, leaving
 * soft trails and linking up when they pass close, in the active theme's accent colours. Calm by
 * design (slow, sparse, low contrast); a single still frame when the user prefers reduced motion.
 */

type Rgb = [number, number, number];

interface Mote {
  x: number;
  y: number;
  speed: number;
  size: number;
  hue: 0 | 1;
}

const LINK_DISTANCE = 120;
const FALLBACK: [Rgb, Rgb] = [
  [245, 165, 36],
  [224, 118, 26],
];

/** A CSS colour (any syntax the browser knows, incl. color-mix) as sRGB bytes. */
function toRgb(css: string, scratch: CanvasRenderingContext2D): Rgb | null {
  if (!css) return null;
  scratch.clearRect(0, 0, 1, 1);
  scratch.fillStyle = "#000";
  scratch.fillStyle = css;
  scratch.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = scratch.getImageData(0, 0, 1, 1).data;
  return a === 0 ? null : [r, g, b];
}

/** The theme's two accents, read through a probe element so `var()` and `color-mix()` resolve. */
function themeAccents(host: HTMLElement, scratch: CanvasRenderingContext2D): [Rgb, Rgb] {
  const probe = document.createElement("span");
  probe.style.display = "none";
  host.appendChild(probe);
  const read = (value: string) => {
    probe.style.color = value;
    return toRgb(getComputedStyle(probe).color, scratch);
  };
  const primary = read("var(--bear-honey)") ?? FALLBACK[0];
  const secondary = read("var(--bear-honey-deep)") ?? FALLBACK[1];
  probe.remove();
  return [primary, secondary];
}

function spawn(width: number, height: number): Mote {
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    speed: 0.15 + Math.random() * 0.3,
    size: 0.6 + Math.random() * 1.4,
    hue: Math.random() < 0.65 ? 0 : 1,
  };
}

/** Direction of the flow at (x, y) and time t: two interfering waves, so currents curl and drift. */
function flowAngle(x: number, y: number, t: number): number {
  return (
    Math.sin(x * 0.0021 + t * 0.00011) * 1.6 +
    Math.cos(y * 0.0026 - t * 0.00009) * 1.6 +
    Math.sin((x + y) * 0.0008 + t * 0.00005)
  );
}

export function WelcomeBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const scratch = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx || !scratch) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let motes: Mote[] = [];
    let accents = themeAccents(canvas.parentElement ?? document.body, scratch);
    let frame = 0;
    let lastAccentRead = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(110, Math.max(40, (width * height) / 16000)));
      motes = Array.from({ length: count }, () => spawn(width, height));
    };

    const draw = (t: number) => {
      // Theme switches restyle the page under us; re-read the accents now and then.
      if (t - lastAccentRead > 1500) {
        accents = themeAccents(canvas.parentElement ?? document.body, scratch);
        lastAccentRead = t;
      }
      // Fade the previous frame instead of clearing it: that fade is the trail.
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0, 0, 0, ${still ? 1 : 0.11})`;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";

      for (const m of motes) {
        const angle = flowAngle(m.x, m.y, t);
        m.x += Math.cos(angle) * m.speed;
        m.y += Math.sin(angle) * m.speed;
        if (m.x < -20 || m.x > width + 20 || m.y < -20 || m.y > height + 20) {
          Object.assign(m, spawn(width, height));
        }
      }

      for (let i = 0; i < motes.length; i++) {
        const a = motes[i];
        for (let j = i + 1; j < motes.length; j++) {
          const b = motes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > LINK_DISTANCE * LINK_DISTANCE) continue;
          const [r, g, bl] = accents[a.hue];
          const alpha = (1 - Math.sqrt(d2) / LINK_DISTANCE) * 0.1;
          ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${alpha})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      for (const m of motes) {
        const [r, g, b] = accents[m.hue];
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.42)`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (t: number) => {
      draw(t);
      frame = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener("resize", resize);
    if (still) draw(0);
    else frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="bear-welcome-backdrop" aria-hidden>
      <span className="bear-welcome-orb bear-welcome-orb-a" />
      <span className="bear-welcome-orb bear-welcome-orb-b" />
      <span className="bear-welcome-orb bear-welcome-orb-c" />
      <span className="bear-welcome-grid" />
      <canvas ref={canvasRef} className="bear-welcome-canvas" />
      <span className="bear-welcome-vignette" />
    </div>
  );
}
