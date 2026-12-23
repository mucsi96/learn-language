import { useEffect, useRef } from "react"
import { createParticles, step, type Particle } from "./confetti"

function draw(ctx: CanvasRenderingContext2D, p: Particle) {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate((p.rotation * Math.PI) / 180)
  ctx.globalAlpha = Math.max(0, p.opacity)
  ctx.fillStyle = p.color
  ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
  ctx.restore()
}

/**
 * Legacy `app-confetti`: a decorative canvas over the whole viewport that
 * lets every click through, animating until every piece is gone.
 */
export function Confetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    let particles = createParticles(canvas.width)
    let frame = 0

    function animate() {
      if (!canvas || !ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles = step(particles, canvas.height)
      particles.forEach((p) => draw(ctx, p))
      if (particles.length > 0) frame = requestAnimationFrame(animate)
    }

    animate()
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="pointer-events-none fixed top-0 left-0 z-[1000] h-screen w-screen">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-testid="confetti"
        className="block size-full"
      />
    </div>
  )
}
