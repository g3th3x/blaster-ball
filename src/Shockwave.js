const TAU = Math.PI * 2

// Expanding shockwave ring: originates at the player's center and
// destroys every enemy it catches up with. Fades out as it reaches
// maxRadius (typically the screen diagonal).
export class Shockwave {
    constructor(x, y, maxRadius, speed = 12, lineWidth = 8) {
        this.x = x
        this.y = y
        this.radius = 0
        this.maxRadius = maxRadius
        this.speed = speed // px per frame
        this.lineWidth = lineWidth
        this.alpha = 1
        this.dead = false
    }

    draw(ctx) {
        ctx.save()
        ctx.globalAlpha = this.alpha
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.radius, 0, TAU)
        ctx.strokeStyle = "orange"
        ctx.lineWidth = this.lineWidth
        ctx.stroke()
        ctx.restore()
    }

    update(ctx, dt) {
        this.draw(ctx)
        this.radius += this.speed * dt
        // Fade proportionally to how far the ring has traveled
        this.alpha = Math.max(0, 1 - this.radius / this.maxRadius)
        if (this.radius >= this.maxRadius) this.dead = true
    }
}