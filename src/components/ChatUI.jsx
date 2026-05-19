import React, { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';

/**
 * Renders the scrollable chat message list.
 * - Uses stable msg.id (not array index) as React key
 * - Renders AI reply via react-markdown (handles bold, code, lists from Gemini)
 * - Shows a typing indicator while isTyping is true
 * - Shows a bouncing dot shimmer if aiReply is null (optimistic update)
 */
const ChatUI = ({ history, isTyping }) => {
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [history, isTyping]);

    return (
        <div className="flex flex-col h-full bg-gray-900 bg-opacity-80 rounded-lg p-4 shadow-xl border border-gray-700">
            <div className="flex-1 overflow-y-auto mb-4 space-y-4 pr-2">

                {history.length === 0 && !isTyping && (
                    <div className="flex items-center justify-center h-full text-gray-500 text-sm">
                        👋 Say something to start chatting with Pihu AI!
                    </div>
                )}

                {history.map((msg) => (
                    /* Use stable id, not array index, to avoid React reconciliation bugs */
                    <div key={msg._id || msg.id || msg.timestamp} className="flex flex-col space-y-2">

                        {/* User Message */}
                        <div className="flex justify-end">
                            <div className="bg-green-600 text-white px-4 py-2 rounded-lg rounded-tr-none max-w-[80%] shadow-md">
                                <p className="whitespace-pre-wrap break-words">{msg.userMessage}</p>
                                <p className="text-xs text-green-200 mt-1 text-right">
                                    {new Date(msg.timestamp).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    })}
                                </p>
                            </div>
                        </div>

                        {/* AI Message — null means still loading (optimistic placeholder) */}
                        <div className="flex justify-start">
                            <div className="bg-gray-700 text-white px-4 py-2 rounded-lg rounded-tl-none max-w-[80%] shadow-md">
                                {msg.aiReply === null ? (
                                    /* Shimmer / loading skeleton while awaiting reply */
                                    <div className="flex space-x-2 py-1">
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                ) : (
                                    <>
                                        {/* react-markdown parses Gemini's markdown output */}
                                        <div className="prose prose-invert prose-sm max-w-none break-words">
                                            <ReactMarkdown>{msg.aiReply}</ReactMarkdown>
                                        </div>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {new Date(msg.timestamp).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </p>
                                    </>
                                )}
                            </div>
                        </div>

                    </div>
                ))}

                {/* Typing indicator for subsequent messages */}
                {isTyping && history.length > 0 && (
                    <div className="flex justify-start">
                        <div className="bg-gray-700 text-white px-4 py-2 rounded-lg rounded-tl-none shadow-md">
                            <div className="flex space-x-2">
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>
        </div>
    );
};

export default ChatUI;
