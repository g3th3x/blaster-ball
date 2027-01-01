const TAU = Math.PI * 2

export class Enemy {
    constructor(x, y, radius, color, vx, vy) {
        this.x = x
        this.y = y
        this.radius = radius
        this.targetRadius = radius
        this.color = color
        this.velocity = { x: vx, y: vy }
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
        // Smoothly shrink toward the target radius (replaces the old GSAP tween)
        if (this.radius > this.targetRadius) {
            this.radius = Math.max(this.targetRadius, this.radius - 0.5 * dt)
        }
        this.x += this.velocity.x * dt
        this.y += this.velocity.y * dt
    }
}