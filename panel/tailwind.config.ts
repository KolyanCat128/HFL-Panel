export default {
    content: ['./resources/js/**/*.{ts,tsx}', './resources/views/**/*.blade.php'],
    theme: {
        extend: {
            colors: {
                'hfl-green': '#39FF14',
                'hfl-green-dim': '#2bcc10',
                'hfl-green-glow': 'rgba(57, 255, 20, 0.3)',
                'hfl-dark': '#0a0a0a',
                'hfl-dark-2': '#111111',
                'hfl-dark-3': '#1a1a1a',
                'hfl-dark-4': '#222222',
                'hfl-border': '#333333',
                'hfl-text': '#e0e0e0',
                'hfl-text-dim': '#888888',
                'hfl-red': '#ff3333',
                'hfl-yellow': '#ffcc00',
                'hfl-blue': '#3399ff',
            },
            fontFamily: {
                mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            boxShadow: {
                'hfl-glow': '0 0 20px rgba(57, 255, 20, 0.15)',
                'hfl-glow-strong': '0 0 40px rgba(57, 255, 20, 0.3)',
            },
        },
    },
    plugins: [],
};
