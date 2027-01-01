const TAU = Math.PI * 2
const FRICTION = 0.99

export class Particle {
    constructor(x, y, radius, color, vx, vy) {
        this.velocity = { x: 0, y: 0 }
        this.reset(x, y, radius, color, vx, vy)
    }

    reset(x, y, radius, color, vx, vy) {
        this.x = x
        this.y = y
        this.radius = radius
        this.color = color
        this.velocity.x = vx
        this.velocity.y = vy
        this.alpha = 1
    }

    draw(ctx) {
        ctx.save()
        ctx.globalAlpha = this.alpha
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.radius, 0, TAU)
        ctx.fillStyle = this.color
        ctx.fill()
        ctx.restore()
    }

    update(ctx, dt) {
        this.draw(ctx)
        const friction = Math.pow(FRICTION, dt)
        this.velocity.x *= friction
        this.velocity.y *= friction
        this.x += this.velocity.x * dt
        this.y += this.velocity.y * dt
        this.alpha -= 0.01 * dt
    }
}