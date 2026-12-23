/** Legacy `confetti.component.ts`: the particle maths, without the canvas. */

export interface Particle {
  readonly x: number
  readonly y: number
  readonly vx: number
  readonly vy: number
  readonly rotation: number
  readonly rotationSpeed: number
  readonly color: string
  readonly size: number
  readonly opacity: number
}

// Decorative canvas paint, legacy's literal confetti colours (not theme tokens).
const COLORS = [
  "#FF6B6B",
  "#FFD93D",
  "#6BCB77",
  "#4D96FF",
  "#FF6EC7",
  "#845EC2",
  "#FFC75F",
  "#00C9A7",
]

const PARTICLE_COUNT = 150
const GRAVITY = 0.12
const FADE_RATE = 0.001
const INITIAL_VELOCITY_X = 8
const INITIAL_VELOCITY_Y_MIN = -14
const INITIAL_VELOCITY_Y_MAX = -4

function createParticle(canvasWidth: number): Particle {
  return {
    x: Math.random() * canvasWidth,
    y: -10,
    vx: (Math.random() - 0.5) * INITIAL_VELOCITY_X,
    vy:
      Math.random() * (INITIAL_VELOCITY_Y_MAX - INITIAL_VELOCITY_Y_MIN) +
      INITIAL_VELOCITY_Y_MIN,
    rotation: Math.random() * 360,
    rotationSpeed: (Math.random() - 0.5) * 10,
    color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
    size: Math.random() * 24 + 12,
    opacity: 1,
  }
}

/** The 150 pieces dropped from just above the top edge of a canvas this wide. */
export function createParticles(canvasWidth: number): Particle[] {
  return Array.from({ length: PARTICLE_COUNT }, () =>
    createParticle(canvasWidth)
  )
}

function updateParticle(p: Particle): Particle {
  return {
    ...p,
    x: p.x + p.vx,
    y: p.y + p.vy,
    vy: p.vy + GRAVITY,
    rotation: p.rotation + p.rotationSpeed,
    opacity: p.opacity - FADE_RATE,
  }
}

/**
 * One frame: every piece moves, then the faded ones and those 50 px below
 * a canvas this high are dropped.
 */
export function step(
  particles: readonly Particle[],
  canvasHeight: number
): Particle[] {
  return particles
    .map(updateParticle)
    .filter((p) => p.opacity > 0 && p.y < canvasHeight + 50)
}
