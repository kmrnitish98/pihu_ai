import React, { useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import Avatar from './components/Avatar';
import ChatUI from './components/ChatUI';
import VoiceInput from './components/VoiceInput';
import FileUploader from './components/FileUploader';
import SettingsModal from './components/SettingsModal';
import { sendMessage, getHistory, clearMemory } from './services/api';
import ErrorBoundary from './components/ErrorBoundary';
import { MoreVertical, MessageSquare, Upload, Trash2, Mic, Settings } from 'lucide-react';

function App() {
    const [history, setHistory] = useState([]);
    const [isTyping, setIsTyping] = useState(false);
    const [speaking, setSpeaking] = useState(false);
    const [hindiMode, setHindiMode] = useState(false);
    const [serverError, setServerError] = useState(null);
    const [emotion, setEmotion] = useState('neutral');

    // UI States
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isFileUploadOpen, setIsFileUploadOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const synthRef = useRef(window.speechSynthesis);
    const cachedVoicesRef = useRef([]);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const data = await getHistory();
                setHistory(data.map(m => ({ ...m, id: m._id || m.timestamp })));
                setServerError(null);
            } catch (error) {
                console.error('Failed to load history', error);
                setServerError('Backend server is not reachable.');
            }
        };
        fetchHistory();
    }, []);

    const getVoices = () =>
        new Promise((resolve) => {
            const voices = synthRef.current.getVoices();
            if (voices.length) {
                cachedVoicesRef.current = voices;
                return resolve(voices);
            }
            synthRef.current.addEventListener(
                'voiceschanged',
                () => {
                    const loaded = synthRef.current.getVoices();
                    cachedVoicesRef.current = loaded;
                    resolve(loaded);
                },
                { once: true }
            );
        });

    const speak = async (text) => {
        if (synthRef.current.speaking) {
            synthRef.current.cancel();
        }

        const utterance = new SpeechSynthesisUtterance(text);
        const voices = cachedVoicesRef.current.length
            ? cachedVoicesRef.current
            : await getVoices();

        let selectedVoice = null;
        if (hindiMode) {
            selectedVoice = voices.find((v) => v.lang.includes('hi-IN'));
        }
        if (!selectedVoice) {
            selectedVoice = voices.find((v) => v.lang.includes('en-US')) || voices[0];
        }
        if (selectedVoice) utterance.voice = selectedVoice;

        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => {
            setSpeaking(false);
            setEmotion('neutral');
        };
        utterance.onerror = () => {
            setSpeaking(false);
            setEmotion('neutral');
        };

        synthRef.current.speak(utterance);
    };

    const handleCommand = async (command) => {
        const tempId = `temp-${Date.now()}`;
        const userMsg = { id: tempId, userMessage: command, aiReply: null, timestamp: new Date() };
        setHistory((prev) => [...prev, userMsg]);
        setIsTyping(true);

        try {
            const response = await sendMessage(command);
            setEmotion(response.emotion || 'neutral');
            
            setHistory((prev) =>
                prev.map((m) => m.id === tempId ? { ...m, aiReply: response.reply } : m)
            );
            setServerError(null);
            speak(response.reply);
        } catch (error) {
            console.error('Error processing command', error);
            const errText = `⚠️ ${error.message || 'Failed to get a response.'}`;
            setHistory((prev) =>
                prev.map((m) => m.id === tempId ? { ...m, aiReply: errText } : m)
            );
            setServerError(error.message);
            setEmotion('sad');
        } finally {
            setIsTyping(false);
        }
    };

    const handleClearMemory = async () => {
        if (confirm("Are you sure you want to clear memory and chat history?")) {
            await clearMemory();
            setHistory([]);
            setIsMenuOpen(false);
        }
    };

    return (
        <main id="app-main-container" className="h-screen w-screen bg-gray-900 text-white overflow-hidden relative">

            {/* Server Error Banner */}
            {serverError && (
                <div className="absolute top-0 w-full bg-red-900 border-b border-red-700 text-red-200 text-sm px-4 py-2 flex items-center gap-2 z-50">
                    <span>⚠️</span>
                    <span>{serverError}</span>
                    <button onClick={() => setServerError(null)} className="ml-auto text-red-400 hover:text-white">✕</button>
                </div>
            )}

            {/* Full Screen 3D Avatar */}
            <section 
                id="3d-avatar-container"
                aria-label="3D Avatar Interaction Area"
                className="absolute inset-0 bg-cover bg-center transition-all duration-500"
                style={{ backgroundImage: 'url("/mountain.jpg")', filter: isChatOpen ? 'blur(4px) brightness(0.6)' : 'none' }}
            >
                <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
                    <ambientLight intensity={0.5} />
                    <pointLight position={[10, 10, 10]} />
                    <Environment preset="sunset" />
                    <ErrorBoundary fallback={<mesh><boxGeometry /><meshStandardMaterial color="#1e40af" /></mesh>}>
                        <Avatar speaking={speaking} emotion={emotion} />
                    </ErrorBoundary>
                    <OrbitControls enableZoom={false} enablePan={false} />
                </Canvas>
            </section>

            {/* Hidden Chat UI Glassmorphism */}
            <section id="chat-ui-section" aria-label="Chat Interface" className={`absolute left-0 top-0 h-full w-full md:w-1/3 min-w-[300px] max-w-sm backdrop-blur-xl bg-black/40 border-r border-white/10 shadow-2xl transition-transform duration-500 z-30 ${isChatOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="h-full flex flex-col p-4">
                    <div className="flex justify-between items-center mb-4">
                        <h1 className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
                            ✨ Pihu AI
                        </h1>
                        <button onClick={() => setIsChatOpen(false)} className="p-2 text-gray-300 hover:text-white rounded-full hover:bg-white/10 transition-colors">
                            ✕
                        </button>
                    </div>
                    <div className="flex-1 overflow-hidden relative rounded-xl bg-black/20 border border-white/5">
                        <ChatUI history={history} isTyping={isTyping} />
                    </div>
                </div>
            </section>

            {/* Language Toggle */}
            <nav id="language-navigation" aria-label="Language Selection" className="absolute top-4 left-4 flex gap-2 z-20">
                {!isChatOpen && (
                    <button
                        id="language-toggle-btn"
                        onClick={() => setHindiMode(!hindiMode)}
                        className={`px-4 py-2 rounded-full text-sm font-semibold backdrop-blur-md transition-all shadow-lg border border-white/10 ${hindiMode ? 'bg-orange-500/80 text-white' : 'bg-black/50 text-gray-200 hover:bg-black/70'}`}
                    >
                        {hindiMode ? '🇮🇳 Hindi' : '🇺🇸 English'}
                    </button>
                )}
            </nav>

            {/* Floating 3-Dot Menu */}
            <nav id="floating-action-menu" aria-label="Main Menu" className="absolute top-6 right-6 z-40">
                <button 
                    id="main-menu-toggle"
                    aria-expanded={isMenuOpen}
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="p-3 bg-black/50 backdrop-blur-md rounded-full text-white hover:bg-black/70 border border-white/10 shadow-xl transition-all"
                >
                    <MoreVertical size={24} />
                </button>

                {isMenuOpen && (
                    <div className="absolute top-14 right-0 mt-2 w-48 bg-gray-900/90 backdrop-blur-lg border border-white/10 rounded-2xl shadow-2xl overflow-hidden py-2 flex flex-col text-sm text-gray-200 animate-fade-in">
                        <button onClick={() => { setIsChatOpen(!isChatOpen); setIsMenuOpen(false); }} className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 transition-colors w-full text-left">
                            <MessageSquare size={18} /> {isChatOpen ? 'Hide Chat' : 'Open Chat'}
                        </button>
                        <button onClick={() => { setIsFileUploadOpen(true); setIsMenuOpen(false); }} className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 transition-colors w-full text-left">
                            <Upload size={18} /> Upload Context
                        </button>
                        <button onClick={() => { setHindiMode(!hindiMode); setIsMenuOpen(false); }} className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 transition-colors w-full text-left">
                            <Mic size={18} /> Toggle Voice (Hi/En)
                        </button>
                        <button onClick={() => { setIsSettingsOpen(true); setIsMenuOpen(false); }} className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 transition-colors w-full text-left">
                            <Settings size={18} /> AI Settings
                        </button>
                        <button onClick={handleClearMemory} className="flex items-center gap-3 px-4 py-3 hover:bg-red-500/20 text-red-400 hover:text-red-300 transition-colors w-full text-left border-t border-white/10 mt-1">
                            <Trash2 size={18} /> Clear Memory
                        </button>
                    </div>
                )}
            </nav>

            {/* Floating Voice Button */}
            <VoiceInput
                onCommand={handleCommand}
                disabled={isTyping || speaking}
                lang={hindiMode ? 'hi-IN' : 'en-US'}
            />

            {/* Modals */}
            {isFileUploadOpen && <FileUploader onClose={() => setIsFileUploadOpen(false)} />}
            {isSettingsOpen && <SettingsModal onClose={() => setIsSettingsOpen(false)} />}
            
        </main>
    );
}

export default App;
