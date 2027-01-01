const TAU = Math.PI * 2

export class Missile {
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
        this.dead = false
    }

    draw(ctx) {
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.radius, 0, TAU)
        ctx.fillStyle = this.color
        ctx.fill()
    }

    update(ctx, dt) {
        this.draw(ctx)
        this.x += this.velocity.x * dt
        this.y += this.velocity.y * dt
    }
}