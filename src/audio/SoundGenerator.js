/**
 * SoundGenerator - Procedural Audio Synthesis Engine
 * 
 * Generates sounds procedurally using Web Audio API.
 * Supports multiple wave types, ADSR envelopes, and effects.
 * No external libraries required.
 */

class SoundGeneratorClass {
    constructor() {
        /** @type {AudioContext|null} */
        this.audioContext = null;

        /** @type {GainNode|null} */
        this.masterGain = null;

        /** @type {number} */
        this.masterVolume = 0.5;

        /** @type {boolean} */
        this.muted = false;

        /** @type {Map<string, AudioBuffer>} */
        this.cachedBuffers = new Map();
    }

    /**
     * Initializes the AudioContext (must be called after user interaction)
     */
    init() {
        if (this.audioContext) return this;

        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value = this.masterVolume;
            this.masterGain.connect(this.audioContext.destination);
            console.log('🔊 SoundGenerator initialized');
        } catch (e) {
            console.error('Web Audio API not supported:', e);
        }

        return this;
    }

    /**
     * Resume AudioContext if suspended (required for browsers)
     */
    async resume() {
        if (this.audioContext?.state === 'suspended') {
            await this.audioContext.resume();
        }
    }

    /**
     * Set master volume
     * @param {number} volume - 0.0 to 1.0
     */
    setVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        if (this.masterGain) {
            this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
        }
    }

    /**
     * Toggle mute
     */
    toggleMute() {
        this.muted = !this.muted;
        if (this.masterGain) {
            this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
        }
        return this.muted;
    }

    /**
     * Apply ADSR envelope to a gain node
     * @param {GainNode} gainNode 
     * @param {Object} envelope - { attack, decay, sustain, release }
     * @param {number} startTime 
     * @param {number} duration 
     */
    applyADSR(gainNode, envelope, startTime, duration) {
        const { attack = 0.01, decay = 0.1, sustain = 0.7, release = 0.2 } = envelope;
        const gain = gainNode.gain;

        gain.setValueAtTime(0, startTime);
        gain.linearRampToValueAtTime(1, startTime + attack);
        gain.linearRampToValueAtTime(sustain, startTime + attack + decay);

        const releaseStart = startTime + duration - release;
        if (releaseStart > startTime + attack + decay) {
            gain.setValueAtTime(sustain, releaseStart);
        }
        gain.linearRampToValueAtTime(0, startTime + duration);
    }

    /**
     * Apply frequency sweep effect
     * @param {OscillatorNode} oscillator 
     * @param {number} startFreq 
     * @param {number} endFreq 
     * @param {number} startTime 
     * @param {number} duration 
     * @param {string} curve - 'linear' or 'exponential'
     */
    applySweep(oscillator, startFreq, endFreq, startTime, duration, curve = 'exponential') {
        const freq = oscillator.frequency;
        freq.setValueAtTime(startFreq, startTime);

        if (curve === 'exponential' && startFreq > 0 && endFreq > 0) {
            freq.exponentialRampToValueAtTime(endFreq, startTime + duration);
        } else {
            freq.linearRampToValueAtTime(endFreq, startTime + duration);
        }
    }

    /**
     * Apply tremolo effect (amplitude modulation)
     * @param {GainNode} gainNode 
     * @param {number} rate - Hz
     * @param {number} depth - 0.0 to 1.0
     * @param {number} startTime 
     * @param {number} duration 
     */
    applyTremolo(gainNode, rate, depth, startTime, duration) {
        if (!this.audioContext) return;

        const lfo = this.audioContext.createOscillator();
        const lfoGain = this.audioContext.createGain();

        lfo.type = 'sine';
        lfo.frequency.value = rate;
        lfoGain.gain.value = depth;

        lfo.connect(lfoGain);
        lfoGain.connect(gainNode.gain);

        lfo.start(startTime);
        lfo.stop(startTime + duration);
    }

    /**
     * Apply vibrato effect (frequency modulation)
     * @param {OscillatorNode} oscillator 
     * @param {number} rate - Hz
     * @param {number} depth - cents
     * @param {number} startTime 
     * @param {number} duration 
     */
    applyVibrato(oscillator, rate, depth, startTime, duration) {
        if (!this.audioContext) return;

        const lfo = this.audioContext.createOscillator();
        const lfoGain = this.audioContext.createGain();

        lfo.type = 'sine';
        lfo.frequency.value = rate;
        lfoGain.gain.value = depth;

        lfo.connect(lfoGain);
        lfoGain.connect(oscillator.frequency);

        lfo.start(startTime);
        lfo.stop(startTime + duration);
    }

    /**
     * Add randomization to a value within a percentage range
     * @param {number} value 
     * @param {number} variation - 0.0 to 1.0 (e.g., 0.1 = ±10%)
     */
    randomize(value, variation) {
        const range = value * variation;
        return value + (Math.random() * 2 - 1) * range;
    }

    /**
     * Generate a basic tone
     * @param {Object} options 
     */
    playTone(options = {}) {
        if (!this.audioContext || this.muted) return null;

        const {
            frequency = 440,
            type = 'sine',       // sine, square, sawtooth, triangle
            duration = 0.3,
            volume = 0.5,
            envelope = {},
            sweep = null,       // { endFreq, curve }
            tremolo = null,     // { rate, depth }
            vibrato = null,     // { rate, depth }
            variation = 0,      // Random variation factor
            detune = 0          // Cents to detune
        } = options;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Apply variation
        const freq = variation > 0 ? this.randomize(frequency, variation) : frequency;
        const dur = variation > 0 ? this.randomize(duration, variation * 0.5) : duration;

        // Create oscillator
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        osc.detune.value = detune;

        // Create gain for this sound
        const gainNode = ctx.createGain();
        gainNode.gain.value = volume;

        // Connect chain: osc -> gainNode -> masterGain
        osc.connect(gainNode);
        gainNode.connect(this.masterGain);

        // Apply ADSR
        this.applyADSR(gainNode, envelope, now, dur);

        // Apply effects
        if (sweep) {
            this.applySweep(osc, freq, sweep.endFreq, now, dur, sweep.curve);
        }
        if (tremolo) {
            this.applyTremolo(gainNode, tremolo.rate, tremolo.depth, now, dur);
        }
        if (vibrato) {
            this.applyVibrato(osc, vibrato.rate, vibrato.depth, now, dur);
        }

        // Start and stop
        osc.start(now);
        osc.stop(now + dur);

        return { oscillator: osc, gain: gainNode, duration: dur };
    }

    /**
     * Generate white noise burst
     * @param {Object} options 
     */
    playNoise(options = {}) {
        if (!this.audioContext || this.muted) return null;

        const {
            duration = 0.1,
            volume = 0.3,
            envelope = { attack: 0.001, decay: 0.05, sustain: 0.3, release: 0.05 },
            filterFreq = null,  // Lowpass filter frequency
            variation = 0
        } = options;

        const ctx = this.audioContext;
        const now = ctx.currentTime;
        const dur = variation > 0 ? this.randomize(duration, variation) : duration;

        // Create noise buffer
        const bufferSize = ctx.sampleRate * dur;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        // Create source
        const source = ctx.createBufferSource();
        source.buffer = buffer;

        // Create gain
        const gainNode = ctx.createGain();
        gainNode.gain.value = volume;

        // Optional filter
        let lastNode = source;
        if (filterFreq) {
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = filterFreq;
            source.connect(filter);
            lastNode = filter;
        }

        lastNode.connect(gainNode);
        gainNode.connect(this.masterGain);

        // Apply envelope
        this.applyADSR(gainNode, envelope, now, dur);

        source.start(now);
        source.stop(now + dur);

        return { source, gain: gainNode, duration: dur };
    }

    /**
     * Play an arpeggio (sequence of notes)
     * @param {Object} options 
     */
    playArpeggio(options = {}) {
        if (!this.audioContext || this.muted) return null;

        const {
            baseFrequency = 440,
            intervals = [0, 4, 7],  // Semitone intervals (major chord)
            noteLength = 0.1,
            type = 'triangle',
            volume = 0.4,
            ascending = true,
            variation = 0
        } = options;

        const notes = ascending ? intervals : [...intervals].reverse();

        notes.forEach((interval, index) => {
            setTimeout(() => {
                const freq = baseFrequency * Math.pow(2, interval / 12);
                this.playTone({
                    frequency: freq,
                    type,
                    duration: noteLength * 1.5,
                    volume: volume * (1 - index * 0.1),
                    envelope: { attack: 0.01, decay: 0.05, sustain: 0.6, release: 0.1 },
                    variation
                });
            }, index * noteLength * 1000);
        });
    }

    /**
     * Generate sound for offline rendering (for WAV export)
     * @param {Object} options 
     * @param {number} sampleRate 
     * @returns {Promise<AudioBuffer>}
     */
    async renderOffline(options, sampleRate = 44100) {
        const duration = options.duration || 0.5;
        const offlineCtx = new OfflineAudioContext(1, sampleRate * duration, sampleRate);

        // Similar to playTone but on offline context
        const {
            frequency = 440,
            type = 'sine',
            volume = 0.5,
            envelope = {},
            sweep = null
        } = options;

        const osc = offlineCtx.createOscillator();
        osc.type = type;
        osc.frequency.value = frequency;

        const gainNode = offlineCtx.createGain();
        gainNode.gain.value = volume;

        osc.connect(gainNode);
        gainNode.connect(offlineCtx.destination);

        // Apply ADSR
        const now = 0;
        const { attack = 0.01, decay = 0.1, sustain = 0.7, release = 0.2 } = envelope;
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(volume, now + attack);
        gainNode.gain.linearRampToValueAtTime(volume * sustain, now + attack + decay);
        gainNode.gain.setValueAtTime(volume * sustain, now + duration - release);
        gainNode.gain.linearRampToValueAtTime(0, now + duration);

        if (sweep) {
            osc.frequency.setValueAtTime(frequency, now);
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, sweep.endFreq), now + duration);
        }

        osc.start(0);
        osc.stop(duration);

        return await offlineCtx.startRendering();
    }
}

// Singleton
const SoundGenerator = new SoundGeneratorClass();

export default SoundGenerator;
