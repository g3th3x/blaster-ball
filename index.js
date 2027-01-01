import { Player } from "./src/Player.js"
import { Missile } from "./src/Missile.js"
import { Enemy } from "./src/Enemy.js"
import { Particle } from "./src/Particle.js"
import { Stars } from "./src/Stars.js"
import { Shockwave } from "./src/Shockwave.js"
import { initSounds, playSound } from "./src/engine/soundHandler.js"

const FRAME_MS = 1000 / 60
// Speeds are px per frame (dt = 1.0 at 60 fps) — same as the original algorithm
let missileSpeed = 5
let enemySpeed = 1
const ENEMY_SPAWN_INTERVAL = 1000 // ms
const PLAYER_RADIUS = 10
const MISSILE_RADIUS = 5
const BOMB_SCORE = 1000 // score needed to unlock the B-key blast
const SPEED_BOOST_SCORE = 500 // score interval at which missile/enemy speeds increase
const SPEED_BOOST = 0.1

window.addEventListener("load", () => {
    const cvs = document.querySelector("canvas")
    const ctx = cvs.getContext("2d")

    function resize() {
        cvs.width = window.innerWidth
        cvs.height = window.innerHeight
        ctx.imageSmoothingEnabled = false
    }

    resize()
    window.addEventListener("resize", resize)

    const startGameBtn = document.querySelector("#startGameBtn")
    const restartGameBtn = document.querySelector("#restartGameBtn")
    const settingsBtn = document.querySelector("#settingsBtn")
    const backBtn = document.querySelector("#backBtn")
    const resetScoreBtn = document.querySelector("#resetScoreBtn")

    const mainWindow = document.querySelector("#mainWindow")
    const modalWindow = document.querySelector("#modalWindow")
    const pauseWindow = document.querySelector("#pauseWindow")
    const setWindow = document.querySelector("#setWindow")
    const bombHintEl = document.querySelector("#bombHintEl")

    const currentScoreEl = document.querySelector("#currentScoreEl")
    const gameScoreEl = document.querySelector("#gameScoreEl")
    const highScoreEl = document.querySelector("#highScoreEl")

    const soundVolumeEl = document.querySelector("#soundVolumeEl")

    let highScore = 0
    let currentScore = 0

    let player = new Player(cvs.width / 2, cvs.height / 2, PLAYER_RADIUS, "white")
    let missiles = []
    let enemies = []
    let particles = []
    let shockwave = []
    let stars = new Stars()
    let bombUnlocked = false
    let bombThreshold = BOMB_SCORE // next score that unlocks a blast
    let speedBoostThreshold = SPEED_BOOST_SCORE // next score that boosts speeds

    // Object pools to reduce GC pressure
    const missilePool = []
    const particlePool = []

    let requestId = 0
    let lastTime = 0
    let spawnTimer = 0 // ms until the next enemy spawn

    let isRunning = false
    let isPause = false
    let isGameOver = false

    let volume = 0.5

    function readSettings() {
        highScore = Number(localStorage.getItem("highScore")) || 0
        highScoreEl.textContent = highScore

        const storedVolume = localStorage.getItem("soundVolume")
        volume = storedVolume === null ? 0.5 : Number(storedVolume)
        soundVolumeEl.value = Math.round(volume * 10)
    }

    function init() {
        player = new Player(cvs.width / 2, cvs.height / 2, PLAYER_RADIUS, "white")
        missiles = []
        enemies = []
        particles = []
        shockwave = []
        bombUnlocked = false
        bombThreshold = BOMB_SCORE
        speedBoostThreshold = SPEED_BOOST_SCORE
        missileSpeed = 5
        enemySpeed = 1
        currentScore = 0
        spawnTimer = 0

        currentScoreEl.textContent = '0'
        gameScoreEl.textContent = '0'
        bombHintEl.classList.add("hidden")

        readSettings()

        isPause = false
        isGameOver = false
        isRunning = true
        lastTime = performance.now()
    }

    function setPause(paused) {
        if (!isRunning || isGameOver || paused === isPause) return
        isPause = paused
        if (paused) {
            cancelAnimationFrame(requestId)
            pauseWindow.style.display = "flex"
        } else {
            pauseWindow.style.display = "none"
            lastTime = performance.now() // avoid a huge dt after unpause
            requestId = requestAnimationFrame(animate)
        }
    }

    function unlockBomb() {
        if (bombUnlocked || currentScore < bombThreshold) return
        bombUnlocked = true
        bombHintEl.classList.remove("hidden")
    }

    function applySpeedBoost() {
        // Boost speeds at every 500-point milestone (500, 1000, 1500, ...)
        while (currentScore >= speedBoostThreshold) {
            missileSpeed += SPEED_BOOST
            enemySpeed += SPEED_BOOST
            speedBoostThreshold += SPEED_BOOST_SCORE
        }
    }

    function detonateBomb() {
        if (!bombUnlocked || !isRunning || isPause || isGameOver) return
        bombUnlocked = false
        bombThreshold += BOMB_SCORE // next blast unlocks at the next 1000 points
        bombHintEl.classList.add("hidden")
        const maxRadius = Math.hypot(cvs.width, cvs.height)
        shockwave.push(new Shockwave(player.x, player.y, maxRadius))
        playSound("blast", volume)
    }

    document.addEventListener("keydown", (e) => {
        if (e.code === "KeyP") setPause(!isPause)
        if (e.code === "KeyB") detonateBomb()
    })

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) setPause(true)
    })

    document.addEventListener("click", (e) => {
        // Ignore clicks on UI, and don't fire when the game isn't active
        if (!isRunning || isPause || isGameOver || e.target !== cvs) return

        const angle = Math.atan2(
            e.clientY - cvs.height / 2,
            e.clientX - cvs.width / 2
        )

        const missile =
            missilePool.pop() ??
            new Missile(0, 0, MISSILE_RADIUS, "white", 0, 0)
        missile.reset(
            cvs.width / 2,
            cvs.height / 2,
            MISSILE_RADIUS,
            "white",
            Math.cos(angle) * missileSpeed,
            Math.sin(angle) * missileSpeed
        )
        missiles.push(missile)

        playSound("laser", volume)
    })

    function spawnEnemy() {
        const radius = Math.random() * (30 - 5) + 5

        let x, y

        if (Math.random() < 0.5) {
            x = Math.random() < 0.5 ? 0 - radius : cvs.width + radius
            y = Math.random() * cvs.height
        } else {
            x = Math.random() * cvs.width
            y = Math.random() < 0.5 ? 0 - radius : cvs.height + radius
        }

        const color = `hsl(${Math.random() * 360},50%,50%)`

        const angle = Math.atan2(cvs.height / 2 - y, cvs.width / 2 - x)

        enemies.push(
            new Enemy(
                x,
                y,
                radius,
                color,
                Math.cos(angle) * enemySpeed,
                Math.sin(angle) * enemySpeed
            )
        )
    }

    function explodeEnemy(enemy, missile) {
        // Particle explosion
        for (let i = 0; i < enemy.radius * 2; i++) {
            const particle =
                particlePool.pop() ?? new Particle(0, 0, 0, "", 0, 0)
            particle.reset(
                missile.x,
                missile.y,
                Math.random() * 2,
                enemy.color,
                (Math.random() - 0.5) * (Math.random() * 6),
                (Math.random() - 0.5) * (Math.random() * 6)
            )
            particles.push(particle)
        }

        playSound("blast", volume)

        if (enemy.radius - 10 > 5) {
            // Shrink the enemy
            currentScore += 10
            currentScoreEl.textContent = currentScore
            enemy.targetRadius = enemy.radius - 10
        } else {
            // Remove the enemy from the scene altogether
            currentScore += 15
            currentScoreEl.textContent = currentScore
            enemy.dead = true
        }

        unlockBomb()
    }

    function gameOver() {
        isGameOver = true
        isRunning = false
        cancelAnimationFrame(requestId)

        modalWindow.style.display = "flex"
        gameScoreEl.textContent = currentScore

        if (currentScore > highScore) {
            highScore = currentScore
            localStorage.setItem("highScore", currentScore)
            highScoreEl.textContent = highScore
        }
    }

    function animate(now) {
        requestId = requestAnimationFrame(animate)

        // Delta time in "frames" (1.0 = 60 fps), clamped after tab switches
        const elapsed = Math.min(now - lastTime, 100)
        lastTime = now
        const dt = elapsed / FRAME_MS

        spawnTimer += elapsed
        while (spawnTimer >= ENEMY_SPAWN_INTERVAL) {
            spawnTimer -= ENEMY_SPAWN_INTERVAL
            spawnEnemy()
        }

        ctx.fillStyle = "rgba(0,0,0,0.1)"
        ctx.fillRect(0, 0, cvs.width, cvs.height)

        stars.draw(ctx, cvs.width, cvs.height, now)

        player.draw(ctx)

        // shockwave: expanding rings that destroy every enemy they catch
        for (let i = shockwave.length - 1; i >= 0; i--) {
            const wave = shockwave[i]
            wave.update(ctx, dt)

            for (let j = enemies.length - 1; j >= 0; j--) {
                const enemy = enemies[j]
                if (enemy.dead) continue

                const dist = Math.hypot(enemy.x - wave.x, enemy.y - wave.y)
                if (dist - enemy.radius <= wave.radius) {
                    enemy.dead = true
                    currentScore += 10
                    currentScoreEl.textContent = currentScore
                }
            }

            if (wave.dead) shockwave.splice(i, 1)
        }

        unlockBomb()
        applySpeedBoost()

        // Particles: remove dead ones (reverse pass keeps indices valid)
        for (let i = particles.length - 1; i >= 0; i--) {
            const particle = particles[i]
            if (particle.alpha <= 0) {
                particles.splice(i, 1)
                particlePool.push(particle)
            } else {
                particle.update(ctx, dt)
            }
        }

        // Missiles: move, cull off-screen, collide with enemies
        for (let i = missiles.length - 1; i >= 0; i--) {
            const missile = missiles[i]
            missile.update(ctx, dt)

            const offScreen =
                missile.x + missile.radius < 0 ||
                missile.x - missile.radius > cvs.width ||
                missile.y + missile.radius < 0 ||
                missile.y - missile.radius > cvs.height

            if (offScreen) {
                missile.dead = true
            } else {
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const enemy = enemies[j]
                    if (enemy.dead) continue

                    const dist = Math.hypot(missile.x - enemy.x, missile.y - enemy.y)
                    if (dist - enemy.radius - missile.radius < 0.1) {
                        missile.dead = true
                        explodeEnemy(enemy, missile)
                        break // one missile hits only one enemy
                    }
                }
            }

            if (missile.dead) {
                missiles.splice(i, 1)
                missilePool.push(missile)
            }
        }

        // Enemies: move, collide with player, cull far off-screen
        for (let i = enemies.length - 1; i >= 0; i--) {
            const enemy = enemies[i]
            if (enemy.dead) {
                enemies.splice(i, 1)
                continue
            }

            enemy.update(ctx, dt)

            const dist = Math.hypot(player.x - enemy.x, player.y - enemy.y)
            if (dist - enemy.radius - player.radius < 0.1) {
                gameOver()
                return
            }

            // Enemies fly through the center and away forever — cull them
            const margin = 100
            if (
                enemy.x < -margin ||
                enemy.x > cvs.width + margin ||
                enemy.y < -margin ||
                enemy.y > cvs.height + margin
            ) {
                enemies.splice(i, 1)
            }
        }
    }

    restartGameBtn.addEventListener("click", () => {
        init()
        requestId = requestAnimationFrame(animate)
        modalWindow.style.display = "none"
    })

    startGameBtn.addEventListener("click", () => {
        initSounds() // user gesture: unlock audio
        init()
        requestId = requestAnimationFrame(animate)
        mainWindow.style.display = "none"
    })

    settingsBtn.addEventListener("click", () => {
        readSettings() // sync the slider with the saved volume
        setWindow.style.display = "flex"
        mainWindow.style.display = "none"
    })

    backBtn.addEventListener("click", () => {
        setWindow.style.display = "none"
        mainWindow.style.display = "flex"
    })

    resetScoreBtn.addEventListener("click", () => {
        localStorage.removeItem("highScore")
        highScore = 0
        highScoreEl.textContent = '0'
    })

    soundVolumeEl.addEventListener("change", () => {
        volume = Number(soundVolumeEl.value) / 10
        localStorage.setItem("soundVolume", volume)
    })
})