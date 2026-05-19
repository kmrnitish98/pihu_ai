import React, { useState, useEffect } from 'react';
import { getSettings, updateSettings } from '../services/api';

const SettingsModal = ({ onClose }) => {
    const [settings, setSettings] = useState({ assistantName: '', userName: '', preferences: '' });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getSettings().then(data => {
            setSettings(data);
            setLoading(false);
        });
    }, []);

    const handleSave = async () => {
        await updateSettings(settings);
        onClose();
    };

    if (loading) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-gray-800/80 backdrop-blur-md p-6 rounded-2xl shadow-2xl border border-white/10 w-96 text-white">
                <h2 className="text-xl font-bold mb-4">AI Preferences</h2>
                <div className="mb-4">
                    <label className="block text-sm text-gray-400 mb-1">Assistant Name</label>
                    <input 
                        className="w-full bg-black/30 border border-white/20 rounded p-2 focus:outline-none focus:border-blue-500" 
                        value={settings.assistantName} 
                        onChange={e => setSettings({...settings, assistantName: e.target.value})} 
                    />
                </div>
                <div className="mb-4">
                    <label className="block text-sm text-gray-400 mb-1">User Name</label>
                    <input 
                        className="w-full bg-black/30 border border-white/20 rounded p-2 focus:outline-none focus:border-blue-500" 
                        value={settings.userName} 
                        onChange={e => setSettings({...settings, userName: e.target.value})} 
                    />
                </div>
                <div className="mb-6">
                    <label className="block text-sm text-gray-400 mb-1">Preferences</label>
                    <textarea 
                        className="w-full bg-black/30 border border-white/20 rounded p-2 focus:outline-none focus:border-blue-500 h-24 resize-none" 
                        value={settings.preferences} 
                        onChange={e => setSettings({...settings, preferences: e.target.value})} 
                    />
                </div>
                <div className="flex gap-2 justify-end">
                    <button onClick={onClose} className="px-4 py-2 text-gray-300 hover:text-white">Cancel</button>
                    <button 
                        onClick={handleSave} 
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white font-semibold"
                    >
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SettingsModal;
