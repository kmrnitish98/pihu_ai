import React, { useState } from 'react';
import { uploadFile } from '../services/api';

const FileUploader = ({ onClose }) => {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleUpload = async () => {
        if (!file) return;
        setLoading(true);
        try {
            const res = await uploadFile(file);
            setMessage(res.message);
            setTimeout(onClose, 2000);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-gray-800/80 backdrop-blur-md p-6 rounded-2xl shadow-2xl border border-white/10 w-96">
                <h2 className="text-xl font-bold text-white mb-4">Upload Context Document</h2>
                <input 
                    type="file" 
                    accept=".pdf,.txt,.doc,.docx"
                    onChange={(e) => setFile(e.target.files[0])}
                    className="mb-4 block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                />
                <div className="flex gap-2 justify-end">
                    <button onClick={onClose} className="px-4 py-2 text-gray-300 hover:text-white">Cancel</button>
                    <button 
                        onClick={handleUpload} 
                        disabled={!file || loading}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white font-semibold disabled:opacity-50"
                    >
                        {loading ? 'Uploading...' : 'Upload'}
                    </button>
                </div>
                {message && <p className="mt-4 text-sm text-green-400">{message}</p>}
            </div>
        </div>
    );
};

export default FileUploader;
