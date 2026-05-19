import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, AlertCircle } from 'lucide-react';

/**
 * VoiceInput — handles microphone permission, Web Speech API,
 * continuous listening, and mute/unmute toggle.
 *
 * Props:
 *   onCommand(text)  — called when speech is recognised
 *   disabled         — blocks interaction while an API call is in-flight
 *   lang             — BCP 47 language tag for recognition (e.g. 'en-US', 'hi-IN')
 *   onSpeechStart()  — optional callback when recognition starts
 *   onSpeechEnd()    — optional callback when recognition ends
 */
const VoiceInput = ({ onSpeechStart, onSpeechEnd, onCommand, disabled = false, lang = 'en-US' }) => {
    const [isMuted, setIsMuted]         = useState(true);
    const [errorMsg, setErrorMsg]       = useState(null);
    const [isListening, setIsListening] = useState(false);

    const recognitionRef    = useRef(null);
    const stoppedByUserRef  = useRef(true);
    const streamRef         = useRef(null);  // track getUserMedia stream for cleanup

    const callbacksRef = useRef({ onSpeechStart, onSpeechEnd, onCommand });
    useEffect(() => {
        callbacksRef.current = { onSpeechStart, onSpeechEnd, onCommand };
    }, [onSpeechStart, onSpeechEnd, onCommand]);

    // Error toast — auto-clears after 5 seconds
    const showError = (msg) => {
        setErrorMsg(msg);
        setTimeout(() => setErrorMsg(null), 5000);
    };

    // ── Initialise SpeechRecognition once ──────────────────────────
    useEffect(() => {
        if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
            showError('Your browser does not support Speech Recognition. Please use Chrome or Edge.');
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.continuous      = true;
        recognition.interimResults  = false;
        recognition.lang            = lang;

        recognition.onstart = () => {
            setIsListening(true);
            callbacksRef.current.onSpeechStart?.();
        };

        recognition.onend = () => {
            setIsListening(false);
            callbacksRef.current.onSpeechEnd?.();
            // Auto-restart only if user hasn't explicitly muted
            if (!stoppedByUserRef.current) {
                try { recognition.start(); } catch (_) {}
            }
        };

        recognition.onresult = (event) => {
            const transcript = event.results[event.results.length - 1][0].transcript.trim();
            let commandToSend = transcript;

            // Strip wake-word "pihu" from the front
            if (transcript.toLowerCase().startsWith('pihu')) {
                commandToSend = transcript.substring(4).trim();
            }

            if (commandToSend && callbacksRef.current.onCommand) {
                callbacksRef.current.onCommand(commandToSend);
            }
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            if (event.error === 'not-allowed') {
                showError('Microphone access denied. Please allow microphone permissions in your browser settings.');
                setIsMuted(true);
                stoppedByUserRef.current = true;
                setIsListening(false);
            } else if (event.error === 'audio-capture') {
                showError('No microphone found. Ensure a microphone is installed and configured.');
                setIsMuted(true);
                stoppedByUserRef.current = true;
                setIsListening(false);
            } else if (event.error === 'network') {
                showError('Network error during speech recognition.');
            } else if (event.error === 'no-speech') {
                // Expected — onend will fire and auto-restart
            } else if (event.error !== 'aborted') {
                showError(`Microphone error: ${event.error}`);
            }
        };

        recognitionRef.current = recognition;

        // ── Cleanup: stop recognition AND release microphone stream ──
        return () => {
            stoppedByUserRef.current = true;
            recognition.stop();
            // Release microphone track — prevents memory / device lock leak
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((track) => track.stop());
                streamRef.current = null;
            }
        };
    }, []); // Run once on mount

    // ── Sync recognition language when hindiMode toggles ───────────
    useEffect(() => {
        if (recognitionRef.current) {
            recognitionRef.current.lang = lang;
        }
    }, [lang]);

    // ── Start Listening ────────────────────────────────────────────
    const startListening = useCallback(async () => {
        setErrorMsg(null);
        try {
            // Request permission and grab the stream reference for cleanup
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            stoppedByUserRef.current = false;
            setIsMuted(false);

            if (recognitionRef.current) {
                try { recognitionRef.current.start(); } catch (_) {
                    // May throw if already started — safe to ignore
                }
            }
        } catch (err) {
            console.error('Microphone permission denied:', err);
            showError('Microphone permission denied. Please enable it in your browser settings.');
            setIsMuted(true);
            stoppedByUserRef.current = true;
            setIsListening(false);
        }
    }, []);

    // ── Stop Listening ─────────────────────────────────────────────
    const stopListening = useCallback(() => {
        stoppedByUserRef.current = true;
        setIsMuted(true);
        setIsListening(false);
        recognitionRef.current?.stop();
        // Release the microphone device immediately
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
    }, []);

    const toggleMute = () => {
        if (disabled) return; // Block while API call is in-flight
        if (isMuted) startListening(); else stopListening();
    };

    return (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">

            {/* Error Toast */}
            {errorMsg && (
                <div className="bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 max-w-xs text-sm mb-2">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{errorMsg}</span>
                </div>
            )}

            {/* Listening Indicator */}
            {isListening && !isMuted && (
                <div className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold animate-pulse shadow-md mb-1">
                    🎙 Listening...
                </div>
            )}

            {/* Disabled indicator while API call is pending */}
            {disabled && (
                <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-semibold shadow-md mb-1">
                    ⏳ Processing...
                </div>
            )}

            {/* Mute / Unmute Button */}
            <button
                onClick={toggleMute}
                disabled={disabled}
                title={disabled ? 'Processing...' : isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
                aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                className={`p-4 rounded-full shadow-2xl transition-all duration-300 transform hover:scale-110 
                    ${disabled
                        ? 'bg-gray-500 cursor-not-allowed opacity-60'
                        : isMuted
                            ? 'bg-gray-600 hover:bg-gray-500 shadow-gray-900/50'
                            : 'bg-red-500 hover:bg-red-600 shadow-red-500/50 animate-pulse'
                    } text-white`}
            >
                {isMuted ? <MicOff size={28} /> : <Mic size={28} />}
            </button>
        </div>
    );
};

export default VoiceInput;
