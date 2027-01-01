// Web Audio sound handler: low-latency playback with sound overlap.
// Falls back to HTMLAudioElement if Web Audio is unavailable.

let audioCtx = null
const buffers = new Map()
const fallbackElements = new Map()

export async function initSounds() {
    if (audioCtx) {
        if (audioCtx.state === "suspended") await audioCtx.resume()
        return
    }

    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return // fallback mode: HTMLAudioElement

    audioCtx = new Ctx()

    try {
        const [laser, blast] = await Promise.all([
            loadBuffer("./audio/laser.ogg"),
            loadBuffer("./audio/blast.ogg"),
        ])
        buffers.set("laser", laser)
        buffers.set("blast", blast)
    } catch {
        // Decoding failed — fall back to <audio> elements.
        audioCtx = null
    }
}

async function loadBuffer(url) {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Failed to load ${url}`)
    return audioCtx.decodeAudioData(await res.arrayBuffer())
}

export function playSound(name, volume = 1) {
    if (audioCtx && buffers.has(name)) {
        if (audioCtx.state === "suspended") audioCtx.resume()

        const src = audioCtx.createBufferSource()
        src.buffer = buffers.get(name)

        const gain = audioCtx.createGain()
        gain.gain.value = volume

        src.connect(gain)
        gain.connect(audioCtx.destination)
        src.start()
        return
    }

    // Fallback: HTMLAudioElement
    let el = fallbackElements.get(name)
    if (!el) {
        el = document.querySelector(`audio#sound-${name}`)
        if (!el) return
        fallbackElements.set(name, el)
    }
    el.volume = volume
    el.currentTime = 0
    el.play().catch(() => {
    })
}