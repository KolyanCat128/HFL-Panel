import { useEffect, useRef } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { SearchAddon } from 'xterm-addon-search';
import { WebLinksAddon } from 'xterm-addon-web-links';
import 'xterm/css/xterm.css';

interface Props {
    wsUrl: string;
    onData?: (data: string) => void;
}

export default function XTerminal({ wsUrl, onData }: Props) {
    const termRef = useRef<HTMLDivElement>(null);
    const termInstance = useRef<Terminal | null>(null);

    useEffect(() => {
        if (!termRef.current) return;

        const term = new Terminal({
            fontFamily: 'JetBrains Mono, Fira Code, monospace',
            fontSize: 13,
            theme: {
                background: '#0a0a0a',
                foreground: '#e0e0e0',
                cursor: '#39FF14',
                cursorAccent: '#0a0a0a',
                selectionBackground: 'rgba(57, 255, 20, 0.3)',
                black: '#0a0a0a',
                red: '#ff3333',
                green: '#39FF14',
                yellow: '#ffcc00',
                blue: '#3399ff',
                magenta: '#cc66ff',
                cyan: '#33cccc',
                white: '#e0e0e0',
            },
            cursorBlink: true,
            cursorStyle: 'block',
            scrollback: 10000,
        });

        const fitAddon = new FitAddon();
        const searchAddon = new SearchAddon();
        const webLinksAddon = new WebLinksAddon();

        term.loadAddon(fitAddon);
        term.loadAddon(searchAddon);
        term.loadAddon(webLinksAddon);

        term.open(termRef.current);
        fitAddon.fit();
        termInstance.current = term;

        // Connect WebSocket
        const ws = new WebSocket(wsUrl);
        ws.binaryType = 'arraybuffer';

        ws.onopen = () => {
            term.writeln('\x1b[32m[HFL] Connected to server\x1b[0m\r\n');
        };

        ws.onmessage = (event) => {
            const data = typeof event.data === 'string'
                ? event.data
                : new TextDecoder().decode(event.data);
            term.write(data);
        };

        ws.onclose = () => {
            term.writeln('\r\n\x1b[31m[HFL] Connection closed\x1b[0m');
        };

        ws.onerror = () => {
            term.writeln('\r\n\x1b[31m[HFL] Connection error\x1b[0m');
        };

        term.onData((data) => {
            ws.send(data);
            onData?.(data);
        });

        const resizeObserver = new ResizeObserver(() => {
            fitAddon.fit();
        });
        resizeObserver.observe(termRef.current);

        return () => {
            resizeObserver.disconnect();
            ws.close();
            term.dispose();
        };
    }, [wsUrl]);

    return (
        <div
            ref={termRef}
            className="w-full h-full min-h-[400px] bg-hfl-dark rounded border border-hfl-border"
        />
    );
}
