import { useState, useRef, useEffect } from 'react';
import AppLayout from '@/Layouts/AppLayout';
import axios from 'axios';

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

const quickActions = [
    { label: 'Generate Nginx Config', prompt: 'Generate a production nginx reverse proxy config for a Node.js app on port 3000 with SSL, HTTP/2, security headers, rate limiting' },
    { label: 'Generate Firewall Rules', prompt: 'Generate nftables firewall rules for a web server: allow HTTP/HTTPS/SSH, block everything else, rate limit SSH' },
    { label: 'Optimize VM Performance', prompt: 'What are the best QEMU/KVM performance tuning settings for a high-traffic web server VM with 8 vCPUs and 16GB RAM?' },
    { label: 'Create Automation Flow', prompt: 'Design an automation flow: when CPU exceeds 90% for 5 minutes, scale up the VM, notify via Discord, and create a snapshot' },
    { label: 'Generate Docker Compose', prompt: 'Generate a docker-compose.yml for a LAMP stack with phpMyAdmin, Redis, and automatic SSL via Traefik' },
    { label: 'Troubleshoot Network', prompt: 'VM cannot reach the internet. Bridge br0 is up, IP is assigned via DHCP. What should I check?' },
];

export default function Aurora() {
    const [messages, setMessages] = useState<Message[]>([{
        role: 'assistant',
        content: 'Hello! I\'m **Aurora**, your HFL Panel AI assistant. I can help you with:\n\n- Server configuration generation\n- Monitoring analysis & optimization\n- Automation flow creation\n- Plugin development\n- Troubleshooting\n\nHow can I help you today?',
        timestamp: new Date(),
    }]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [streaming, setStreaming] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, streaming]);

    const sendMessage = async (text?: string) => {
        const msg = text ?? input.trim();
        if (!msg || loading) return;
        setInput('');

        const userMsg: Message = { role: 'user', content: msg, timestamp: new Date() };
        setMessages(prev => [...prev, userMsg]);
        setLoading(true);
        setStreaming('');

        try {
            const history = messages
                .filter(m => m.role !== 'assistant' || messages.indexOf(m) > 0)
                .map(m => ({ role: m.role, content: m.content }));

            const response = await axios.post('/api/v1/aurora/chat', {
                history,
                message: msg,
            });

            const content = response.data?.data ?? 'No response from Aurora.';
            setMessages(prev => [...prev, { role: 'assistant', content, timestamp: new Date() }]);
        } catch (err: any) {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: `**Error:** ${err.response?.data?.message ?? 'Failed to connect to Aurora. Is Ollama running?'}`,
                timestamp: new Date(),
            }]);
        } finally {
            setLoading(false);
            setStreaming('');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const renderMarkdown = (text: string) => {
        // Simple markdown rendering for code blocks
        const parts = text.split(/(```[\s\S]*?```)/g);
        return parts.map((part, i) => {
            if (part.startsWith('```')) {
                const lines = part.split('\n');
                const lang = lines[0].replace('```', '').trim();
                const code = lines.slice(1, -1).join('\n');
                return (
                    <div key={i} className="my-2 rounded overflow-hidden">
                        {lang && (
                            <div className="bg-[#1a1a1a] px-3 py-1 text-xs text-hfl-text-dim border-b border-hfl-border flex justify-between">
                                <span>{lang}</span>
                                <button
                                    onClick={() => navigator.clipboard.writeText(code)}
                                    className="text-hfl-green hover:underline"
                                >
                                    Copy
                                </button>
                            </div>
                        )}
                        <pre className="bg-[#111] p-3 overflow-x-auto text-sm">
                            <code>{code}</code>
                        </pre>
                    </div>
                );
            }
            // Bold
            const bolded = part.replace(/\*\*(.*?)\*\*/g, '<strong class="text-hfl-green">$1</strong>');
            // Inline code
            const coded = bolded.replace(/`(.*?)`/g, '<code class="bg-[#1a1a1a] px-1 rounded text-sm text-hfl-green">$1</code>');
            return <span key={i} dangerouslySetInnerHTML={{ __html: coded.replace(/\n/g, '<br/>') }} />;
        });
    };

    return (
        <AppLayout title="Aurora AI">
            <div className="flex flex-col h-[calc(100vh-120px)] -m-4">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((msg, i) => (
                        <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[70%] rounded-lg px-4 py-3 ${
                                msg.role === 'user'
                                    ? 'bg-hfl-green/10 border border-hfl-green/30'
                                    : 'bg-[#111] border border-hfl-border'
                            }`}>
                                {msg.role === 'assistant' && (
                                    <div className="text-xs text-hfl-green font-bold mb-1">AURORA</div>
                                )}
                                <div className="text-sm leading-relaxed">{renderMarkdown(msg.content)}</div>
                                <div className="text-xs text-hfl-text-dim mt-1 text-right">
                                    {msg.timestamp.toLocaleTimeString()}
                                </div>
                            </div>
                        </div>
                    ))}
                    {loading && (
                        <div className="flex justify-start">
                            <div className="bg-[#111] border border-hfl-border rounded-lg px-4 py-3">
                                <div className="text-xs text-hfl-green font-bold mb-1">AURORA</div>
                                <div className="flex gap-1">
                                    <span className="w-2 h-2 bg-hfl-green rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <span className="w-2 h-2 bg-hfl-green rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <span className="w-2 h-2 bg-hfl-green rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                                {streaming && <div className="text-sm mt-2">{renderMarkdown(streaming)}</div>}
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Quick actions */}
                {messages.length <= 1 && (
                    <div className="px-4 pb-2 flex flex-wrap gap-2">
                        {quickActions.map(qa => (
                            <button
                                key={qa.label}
                                onClick={() => sendMessage(qa.prompt)}
                                className="px-3 py-1.5 text-xs rounded bg-hfl-dark-lighter border border-hfl-border text-hfl-text-dim hover:text-hfl-green hover:border-hfl-green transition-colors"
                            >
                                {qa.label}
                            </button>
                        ))}
                    </div>
                )}

                {/* Input */}
                <div className="border-t border-hfl-border p-4">
                    <div className="flex gap-3 items-end">
                        <textarea
                            ref={inputRef}
                            className="hfl-input flex-1 resize-none min-h-[44px] max-h-[200px]"
                            placeholder="Ask Aurora anything about your infrastructure..."
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            rows={1}
                            disabled={loading}
                        />
                        <button
                            onClick={() => sendMessage()}
                            disabled={!input.trim() || loading}
                            className="hfl-btn-primary px-6 py-2.5 text-sm disabled:opacity-30"
                        >
                            Send
                        </button>
                    </div>
                    <div className="text-xs text-hfl-text-dim mt-1">
                        Press Enter to send, Shift+Enter for new line · Powered by Ollama
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
