import { FIREWORKS } from '../config';
import { createElement } from './dom';

interface Spark {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  ageMs: number;
  color: string;
}

/**
 * A night sky over the whole screen, where a few rockets burst. It goes above the page but below a modal dialog
 * opened after it, as its backdrop.
 */
export function showFireworks(parent: HTMLElement): () => void {
  const canvas = createElement('canvas', 'fireworks');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.popover = 'manual';
  parent.append(canvas);
  canvas.showPopover();
  const stop = animate(canvas);
  return () => {
    stop();
    canvas.remove();
  };
}

/** Draws the bursts until the last spark goes out, then leaves the sky empty. */
function animate(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext('2d');
  // Flashes can be unpleasant to those who asked for less motion.
  if (!context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return () => {};
  }
  let sparks: Spark[] = [];
  let burstCount = 0;
  let startMs: number | null = null;
  let lastMs = 0;
  let frame = requestAnimationFrame(draw);

  function draw(nowMs: number): void {
    startMs ??= nowMs;
    const elapsedMs = lastMs ? Math.min(nowMs - lastMs, 50) : 0;
    lastMs = nowMs;
    const ratio = window.devicePixelRatio;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    if (burstCount < FIREWORKS.bursts && nowMs - startMs >= burstCount * FIREWORKS.intervalMs) {
      sparks.push(...createBurst(burstCount, width, height));
      burstCount += 1;
    }
    sparks = sparks.filter((spark) => (spark.ageMs += elapsedMs) < FIREWORKS.lifeMs);
    context!.setTransform(ratio, 0, 0, ratio, 0, 0);
    context!.clearRect(0, 0, width, height);
    for (const spark of sparks) {
      moveSpark(spark, elapsedMs / 1000);
      drawSpark(context!, spark);
    }
    if (burstCount < FIREWORKS.bursts || sparks.length > 0) {
      frame = requestAnimationFrame(draw);
    }
  }

  return () => cancelAnimationFrame(frame);
}

/** Sparks leaving one point, above and below the popup in turn so that it does not hide them all. */
function createBurst(index: number, width: number, height: number): Spark[] {
  const x = width * (0.15 + Math.random() * 0.7);
  const y = height * ((index % 3 === 2 ? 0.75 : 0.08) + Math.random() * 0.17);
  const color = FIREWORKS.colors[index % FIREWORKS.colors.length]!;
  const reach = Math.min(width, height) * 0.55;
  return Array.from({ length: FIREWORKS.sparks }, (_, spark) => {
    const angle = (spark / FIREWORKS.sparks) * Math.PI * 2;
    const speed = reach * (0.35 + Math.random() * 0.65);
    return { x, y, speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed, ageMs: 0, color };
  });
}

/** The air slows a spark down, and its weight pulls it down. */
function moveSpark(spark: Spark, seconds: number): void {
  const slowing = Math.exp(-2 * seconds);
  spark.speedX *= slowing;
  spark.speedY = spark.speedY * slowing + 60 * seconds;
  spark.x += spark.speedX * seconds;
  spark.y += spark.speedY * seconds;
}

/** A short trail behind the spark, fading with age. */
function drawSpark(context: CanvasRenderingContext2D, { x, y, speedX, speedY, ageMs, color }: Spark): void {
  context.globalAlpha = 1 - (ageMs / FIREWORKS.lifeMs) ** 2;
  context.strokeStyle = color;
  context.lineWidth = 2.5;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x - speedX * 0.08, y - speedY * 0.08);
  context.stroke();
}
