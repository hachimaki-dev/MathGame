/**
 * SoundManager - Central Sound Mapping and Control
 * 
 * Maps game events to procedural sounds.
 * Provides category-based sound generation with coherent parameters.
 * Integrates with EventBus for automatic sound triggering.
 */

import SoundGenerator from './SoundGenerator.js';
import EventBus from '../core/EventBus.js';

/**
 * Sound preset configurations by category
 */
const SOUND_PRESETS = {
    // ==========================================
    // UI SOUNDS
    // ==========================================
    ui_click: {
        frequency: 1200,
        type: 'sine',
        duration: 0.08,
        volume: 0.3,
        envelope: { attack: 0.005, decay: 0.03, sustain: 0.4, release: 0.04 },
        variation: 0.1
    },
    ui_hover: {
        frequency: 800,
        type: 'sine',
        duration: 0.05,
        volume: 0.15,
        envelope: { attack: 0.01, decay: 0.02, sustain: 0.3, release: 0.02 },
        variation: 0.15
    },
    ui_dial_open: {
        frequency: 600,
        type: 'triangle',
        duration: 0.15,
        volume: 0.35,
        envelope: { attack: 0.01, decay: 0.05, sustain: 0.5, release: 0.08 },
        sweep: { endFreq: 1000, curve: 'exponential' },
        variation: 0.05
    },
    ui_dial_hover: {
        frequency: 440,
        type: 'sine',
        duration: 0.06,
        volume: 0.2,
        envelope: { attack: 0.005, decay: 0.02, sustain: 0.5, release: 0.03 },
        variation: 0.2
    },
    ui_dial_confirm: {
        frequency: 880,
        type: 'triangle',
        duration: 0.12,
        volume: 0.4,
        envelope: { attack: 0.005, decay: 0.04, sustain: 0.6, release: 0.06 },
        sweep: { endFreq: 1100, curve: 'linear' },
        variation: 0.05
    },
    ui_cancel: {
        frequency: 300,
        type: 'sawtooth',
        duration: 0.15,
        volume: 0.25,
        envelope: { attack: 0.01, decay: 0.08, sustain: 0.3, release: 0.05 },
        sweep: { endFreq: 150, curve: 'linear' },
        variation: 0.1
    },

    // ==========================================
    // MATH FEEDBACK
    // ==========================================
    math_correct: {
        type: 'arpeggio',
        baseFrequency: 523.25, // C5
        intervals: [0, 4, 7, 12], // Major chord + octave
        noteLength: 0.08,
        waveType: 'triangle',
        volume: 0.4,
        ascending: true,
        variation: 0.05
    },
    math_wrong: {
        type: 'arpeggio',
        baseFrequency: 311.13, // Eb4
        intervals: [0, 1, 0, -1], // Chromatic descent
        noteLength: 0.1,
        waveType: 'sawtooth',
        volume: 0.35,
        ascending: false,
        variation: 0.1
    },
    math_timeout: {
        frequency: 200,
        type: 'square',
        duration: 0.4,
        volume: 0.3,
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.15 },
        tremolo: { rate: 8, depth: 0.4 },
        variation: 0.05
    },

    // ==========================================
    // COMBO SYSTEM
    // ==========================================
    combo_up: {
        frequency: 660,
        type: 'triangle',
        duration: 0.12,
        volume: 0.35,
        envelope: { attack: 0.01, decay: 0.04, sustain: 0.5, release: 0.06 },
        sweep: { endFreq: 880, curve: 'exponential' },
        variation: 0.1
    },
    combo_multiplier: {
        frequency: 440,
        type: 'sawtooth',
        duration: 0.25,
        volume: 0.4,
        envelope: { attack: 0.01, decay: 0.1, sustain: 0.6, release: 0.12 },
        sweep: { endFreq: 880, curve: 'exponential' },
        tremolo: { rate: 12, depth: 0.3 },
        variation: 0.05
    },
    combo_break: {
        frequency: 400,
        type: 'sawtooth',
        duration: 0.3,
        volume: 0.35,
        envelope: { attack: 0.01, decay: 0.15, sustain: 0.4, release: 0.12 },
        sweep: { endFreq: 100, curve: 'exponential' },
        variation: 0.1
    },

    // ==========================================
    // TELEPORT SOUNDS
    // ==========================================
    teleport_charge: {
        frequency: 200,
        type: 'sine',
        duration: 0.25,
        volume: 0.4,
        envelope: { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.1 },
        sweep: { endFreq: 800, curve: 'exponential' },
        tremolo: { rate: 15, depth: 0.3 },
        vibrato: { rate: 8, depth: 20 },
        variation: 0.05
    },
    teleport_flash: {
        type: 'noise',
        duration: 0.1,
        volume: 0.5,
        envelope: { attack: 0.001, decay: 0.03, sustain: 0.4, release: 0.06 },
        filterFreq: 3000,
        variation: 0.1
    },
    teleport_arrive: {
        frequency: 600,
        type: 'sine',
        duration: 0.2,
        volume: 0.35,
        envelope: { attack: 0.01, decay: 0.08, sustain: 0.5, release: 0.1 },
        sweep: { endFreq: 200, curve: 'exponential' },
        variation: 0.1
    },

    // ==========================================
    // COMBAT/IMPACT
    // ==========================================
    laser_hit: {
        type: 'noise',
        duration: 0.08,
        volume: 0.4,
        envelope: { attack: 0.001, decay: 0.02, sustain: 0.5, release: 0.05 },
        filterFreq: 5000,
        variation: 0.15
    },
    impact_shake: {
        frequency: 80,
        type: 'square',
        duration: 0.15,
        volume: 0.5,
        envelope: { attack: 0.001, decay: 0.05, sustain: 0.6, release: 0.08 },
        sweep: { endFreq: 40, curve: 'linear' },
        variation: 0.1
    },

    // ==========================================
    // STOMP ATTACK SOUNDS
    // ==========================================
    stomp_impact: {
        type: 'noise',
        duration: 0.15,
        volume: 0.6,
        envelope: { attack: 0.001, decay: 0.05, sustain: 0.5, release: 0.08 },
        filterFreq: 1500,
        variation: 0.1
    },
    stomp_critical: {
        frequency: 60,
        type: 'sine',
        duration: 0.4,
        volume: 0.8,
        envelope: { attack: 0.001, decay: 0.1, sustain: 0.6, release: 0.2 },
        sweep: { endFreq: 30, curve: 'exponential' },
        variation: 0.05
    },
    enemy_knockback: {
        frequency: 200,
        type: 'sawtooth',
        duration: 0.25,
        volume: 0.5,
        envelope: { attack: 0.01, decay: 0.08, sustain: 0.5, release: 0.1 },
        sweep: { endFreq: 80, curve: 'exponential' },
        variation: 0.1
    },
    enemy_crash: {
        type: 'noise',
        duration: 0.2,
        volume: 0.6,
        envelope: { attack: 0.001, decay: 0.08, sustain: 0.4, release: 0.1 },
        filterFreq: 2000,
        variation: 0.15
    },

    // ==========================================
    // TIMER/WARNINGS
    // ==========================================
    timer_warning: {
        frequency: 440,
        type: 'square',
        duration: 0.15,
        volume: 0.3,
        envelope: { attack: 0.01, decay: 0.05, sustain: 0.5, release: 0.08 },
        variation: 0.05
    },
    timer_critical: {
        frequency: 880,
        type: 'square',
        duration: 0.1,
        volume: 0.4,
        envelope: { attack: 0.005, decay: 0.03, sustain: 0.6, release: 0.05 },
        tremolo: { rate: 10, depth: 0.5 },
        variation: 0.05
    },

    // ==========================================
    // SCORE/ACHIEVEMENT
    // ==========================================
    score_up: {
        frequency: 1000,
        type: 'triangle',
        duration: 0.1,
        volume: 0.25,
        envelope: { attack: 0.01, decay: 0.04, sustain: 0.4, release: 0.04 },
        sweep: { endFreq: 1200, curve: 'linear' },
        variation: 0.15
    },
    achievement: {
        type: 'arpeggio',
        baseFrequency: 784, // G5
        intervals: [0, 4, 7, 12, 16], // Major chord extended
        noteLength: 0.12,
        waveType: 'sine',
        volume: 0.45,
        ascending: true,
        variation: 0.05
    }
};

class SoundManagerClass {
    constructor() {
        /** @type {boolean} */
        this.initialized = false;

        /** @type {Map<string, Object>} */
        this.savedSounds = new Map();

        /** @type {number} */
        this.lastPlayTime = new Map();

        /** @type {number} Minimum time between same sounds (ms) */
        this.rateLimitMs = 50;
    }

    /**
     * Initialize the sound system
     */
    init() {
        if (this.initialized) return this;

        SoundGenerator.init();
        this.setupEventListeners();
        this.initialized = true;

        console.log('🎵 SoundManager initialized with', Object.keys(SOUND_PRESETS).length, 'presets');
        return this;
    }

    /**
     * Resume audio context (call on user interaction)
     */
    async resume() {
        await SoundGenerator.resume();
    }

    /**
     * Setup EventBus listeners for automatic sound triggers
     */
    setupEventListeners() {
        // Sound system events
        EventBus.on('sound:play', ({ name, options }) => this.play(name, options));
        EventBus.on('sound:volume', ({ volume }) => this.setVolume(volume));
        EventBus.on('sound:mute', () => this.toggleMute());

        // Game events - Math
        EventBus.on('math:correct', () => this.play('math_correct'));
        EventBus.on('math:wrong', () => this.play('math_wrong'));
        EventBus.on('math:timeout', () => this.play('math_timeout'));

        // Game events - Teleport
        EventBus.on('player:teleport:start', () => this.play('teleport_charge'));
        EventBus.on('player:teleport:end', () => this.play('teleport_arrive'));

        // Game events - Combo
        EventBus.on('combo:up', () => this.play('combo_up'));
        EventBus.on('combo:multiplier', () => this.play('combo_multiplier'));
        EventBus.on('combo:break', () => this.play('combo_break'));
    }

    /**
     * Play a sound by preset name
     * @param {string} name - Preset name
     * @param {Object} overrides - Optional parameter overrides
     */
    play(name, overrides = {}) {
        if (!this.initialized) {
            this.init();
        }

        const preset = SOUND_PRESETS[name];
        if (!preset) {
            console.warn(`Sound preset '${name}' not found`);
            return null;
        }

        // Rate limiting
        const now = performance.now();
        const lastPlayed = this.lastPlayTime.get(name) || 0;
        if (now - lastPlayed < this.rateLimitMs) {
            return null;
        }
        this.lastPlayTime.set(name, now);

        // Merge preset with overrides
        const options = { ...preset, ...overrides };

        // Handle special types
        if (options.type === 'arpeggio') {
            return SoundGenerator.playArpeggio({
                baseFrequency: options.baseFrequency,
                intervals: options.intervals,
                noteLength: options.noteLength,
                type: options.waveType,
                volume: options.volume,
                ascending: options.ascending,
                variation: options.variation
            });
        } else if (options.type === 'noise') {
            return SoundGenerator.playNoise(options);
        } else {
            return SoundGenerator.playTone(options);
        }
    }

    /**
     * Play with pitch variation based on a value (e.g., combo count)
     * @param {string} name 
     * @param {number} pitchMod - Semitones to shift
     */
    playWithPitch(name, pitchMod) {
        const preset = SOUND_PRESETS[name];
        if (!preset || !preset.frequency) return null;

        const modifiedFreq = preset.frequency * Math.pow(2, pitchMod / 12);
        return this.play(name, { frequency: modifiedFreq });
    }

    /**
     * Save a sound configuration to memory
     * @param {string} name 
     * @param {Object} config 
     */
    saveSound(name, config) {
        this.savedSounds.set(name, config);
    }

    /**
     * Get a saved sound configuration
     * @param {string} name 
     */
    getSavedSound(name) {
        return this.savedSounds.get(name);
    }

    /**
     * Get all preset names
     */
    getPresetNames() {
        return Object.keys(SOUND_PRESETS);
    }

    /**
     * Get preset configuration
     * @param {string} name 
     */
    getPreset(name) {
        return SOUND_PRESETS[name];
    }

    /**
     * Set master volume
     * @param {number} volume - 0.0 to 1.0
     */
    setVolume(volume) {
        SoundGenerator.setVolume(volume);
    }

    /**
     * Toggle mute
     */
    toggleMute() {
        return SoundGenerator.toggleMute();
    }
}

// Singleton
const SoundManager = new SoundManagerClass();

export default SoundManager;
export { SOUND_PRESETS };
