const TAU = Math.PI * 2

// Twinkling starfield background. Coordinates are stored relative (0..1)
// so the field survives canvas resizes without regeneration.
export class Stars {
    constructor(count = 120) {
        this.stars = []
        for (let i = 0; i < count; i++) {
            this.stars.push({
                rx: Math.random(),
                ry: Math.random(),
                radius: Math.random() * 1.5 + 0.5,
                phase: Math.random() * TAU,
                speed: Math.random() * 0.003 + 0.001, // twinkle speed per ms
            })
        }
    }

    draw(ctx, width, height, time) {
        ctx.fillStyle = "white"
        for (const s of this.stars) {
            // Smooth twinkle: alpha oscillates between ~0.15 and 1
            ctx.globalAlpha = 0.575 + 0.425 * Math.sin(time * s.speed + s.phase)
            ctx.beginPath()
            ctx.arc(s.rx * width, s.ry * height, s.radius, 0, TAU)
            ctx.fill()
        }
        ctx.globalAlpha = 1
    }
}