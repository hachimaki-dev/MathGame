/**
 * WavExporter - Export procedural sounds to WAV format
 * 
 * Uses OfflineAudioContext for rendering and manual WAV encoding
 * with ArrayBuffer and DataView for binary file creation.
 */

import SoundGenerator from './SoundGenerator.js';

class WavExporterClass {
    constructor() {
        /** @type {number} */
        this.sampleRate = 44100;

        /** @type {number} */
        this.bitDepth = 16;

        /** @type {number} */
        this.numChannels = 1; // Mono
    }

    /**
     * Render a sound preset to an AudioBuffer
     * @param {Object} options - Sound options
     * @param {number} duration - Override duration
     * @returns {Promise<AudioBuffer>}
     */
    async renderSound(options, duration = null) {
        const opts = { ...options };
        if (duration) opts.duration = duration;

        return await SoundGenerator.renderOffline(opts, this.sampleRate);
    }

    /**
     * Convert AudioBuffer to WAV Blob
     * @param {AudioBuffer} audioBuffer 
     * @returns {Blob}
     */
    audioBufferToWav(audioBuffer) {
        const numChannels = audioBuffer.numberOfChannels;
        const sampleRate = audioBuffer.sampleRate;
        const bitsPerSample = this.bitDepth;
        const bytesPerSample = bitsPerSample / 8;

        // Get audio data
        const channelData = [];
        for (let i = 0; i < numChannels; i++) {
            channelData.push(audioBuffer.getChannelData(i));
        }

        const numSamples = channelData[0].length;
        const dataSize = numSamples * numChannels * bytesPerSample;
        const fileSize = 44 + dataSize; // Header is 44 bytes

        // Create buffer
        const buffer = new ArrayBuffer(fileSize);
        const view = new DataView(buffer);

        // Write WAV header
        let offset = 0;

        // RIFF chunk descriptor
        this.writeString(view, offset, 'RIFF'); offset += 4;
        view.setUint32(offset, fileSize - 8, true); offset += 4;
        this.writeString(view, offset, 'WAVE'); offset += 4;

        // fmt sub-chunk
        this.writeString(view, offset, 'fmt '); offset += 4;
        view.setUint32(offset, 16, true); offset += 4;          // Subchunk1Size (16 for PCM)
        view.setUint16(offset, 1, true); offset += 2;           // AudioFormat (1 = PCM)
        view.setUint16(offset, numChannels, true); offset += 2; // NumChannels
        view.setUint32(offset, sampleRate, true); offset += 4;  // SampleRate
        view.setUint32(offset, sampleRate * numChannels * bytesPerSample, true); offset += 4; // ByteRate
        view.setUint16(offset, numChannels * bytesPerSample, true); offset += 2; // BlockAlign
        view.setUint16(offset, bitsPerSample, true); offset += 2; // BitsPerSample

        // data sub-chunk
        this.writeString(view, offset, 'data'); offset += 4;
        view.setUint32(offset, dataSize, true); offset += 4;

        // Write audio samples
        // Interleave channels if stereo
        for (let i = 0; i < numSamples; i++) {
            for (let ch = 0; ch < numChannels; ch++) {
                let sample = channelData[ch][i];

                // Clamp sample to [-1, 1]
                sample = Math.max(-1, Math.min(1, sample));

                // Convert to 16-bit integer
                const intSample = sample < 0
                    ? sample * 0x8000
                    : sample * 0x7FFF;

                view.setInt16(offset, intSample, true);
                offset += 2;
            }
        }

        return new Blob([buffer], { type: 'audio/wav' });
    }

    /**
     * Write string to DataView
     * @param {DataView} view 
     * @param {number} offset 
     * @param {string} string 
     */
    writeString(view, offset, string) {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    }

    /**
     * Export a sound preset to WAV file
     * @param {Object} options - Sound generation options
     * @param {string} filename - Filename without extension
     * @returns {Promise<void>}
     */
    async exportToFile(options, filename = 'sound') {
        try {
            // Render sound
            const audioBuffer = await this.renderSound(options);

            // Convert to WAV
            const wavBlob = this.audioBufferToWav(audioBuffer);

            // Create download link
            const url = URL.createObjectURL(wavBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${filename}.wav`;

            // Trigger download
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Cleanup
            URL.revokeObjectURL(url);

            console.log(`📥 Exported: ${filename}.wav`);
            return wavBlob;
        } catch (error) {
            console.error('Export failed:', error);
            throw error;
        }
    }

    /**
     * Export multiple sounds to a bundle
     * @param {Array<{name: string, options: Object}>} sounds 
     * @returns {Promise<Map<string, Blob>>}
     */
    async exportBundle(sounds) {
        const blobs = new Map();

        for (const { name, options } of sounds) {
            const audioBuffer = await this.renderSound(options);
            const wavBlob = this.audioBufferToWav(audioBuffer);
            blobs.set(name, wavBlob);
        }

        return blobs;
    }

    /**
     * Get WAV blob for a sound (without downloading)
     * @param {Object} options 
     * @returns {Promise<Blob>}
     */
    async getWavBlob(options) {
        const audioBuffer = await this.renderSound(options);
        return this.audioBufferToWav(audioBuffer);
    }
}

// Singleton
const WavExporter = new WavExporterClass();

export default WavExporter;
