import { describe, expect, it } from "vitest"
import { createParticles, step, type Particle } from "./confetti"

const width = 1400
const height = 900

function particle(overrides: Partial<Particle> = {}): Particle {
  return {
    x: 100,
    y: 100,
    vx: 0,
    vy: 0,
    rotation: 0,
    rotationSpeed: 0,
    color: "#FF6B6B",
    size: 12,
    opacity: 1,
    ...overrides,
  }
}

describe("confetti", () => {
  it("drops 150 pieces from just above the top edge", () => {
    const particles = createParticles(width)

    expect(particles).toHaveLength(150)
    for (const p of particles) {
      expect(p.y).toBe(-10)
      expect(p.opacity).toBe(1)
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThan(width)
      expect(p.vx).toBeGreaterThanOrEqual(-4)
      expect(p.vx).toBeLessThan(4)
      expect(p.vy).toBeGreaterThanOrEqual(-14)
      expect(p.vy).toBeLessThan(-4)
      expect(p.size).toBeGreaterThanOrEqual(12)
      expect(p.size).toBeLessThan(36)
    }
  })

  it("moves, falls, spins and fades each frame", () => {
    const [next] = step(
      [particle({ vx: 2, vy: -3, rotation: 10, rotationSpeed: 4 })],
      height
    )

    expect(next).toMatchObject({
      x: 102,
      y: 97,
      vy: -3 + 0.12,
      rotation: 14,
      opacity: 1 - 0.001,
    })
  })

  it("drops a piece once its opacity reaches 0", () => {
    expect(step([particle({ opacity: 0.0011 })], height)).toHaveLength(1)
    expect(step([particle({ opacity: 0.001 })], height)).toHaveLength(0)
  })

  it("drops a piece once it is 50 px below the canvas", () => {
    expect(step([particle({ y: height + 49.9 })], height)).toHaveLength(1)
    expect(step([particle({ y: height + 50 })], height)).toHaveLength(0)
  })

  it("Animation ends", () => {
    let particles = createParticles(width)
    let frames = 0
    while (particles.length > 0 && frames < 1000) {
      particles = step(particles, height)
      frames++
    }

    expect(particles).toHaveLength(0)
  })
})
