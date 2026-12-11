import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Sparkles, Waves } from 'lucide-react';

interface LiveWaveCanvasProps {
    variant?: 'hero' | 'ambient';
    className?: string;
}

export function LiveWaveCanvas({
    variant = 'hero',
    className = '',
}: LiveWaveCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(true);
    const [isSmooth, setIsSmooth] = useState(true);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let rafId = 0;
        let time = 0;
        let width = 0;
        let height = 0;

        const particles = Array.from({ length: variant === 'hero' ? 42 : 20 }, (_, idx) => ({
            x: (idx * 0.073) % 1,
            y: 0.25 + ((idx * 0.137) % 0.55),
            r: variant === 'hero' ? 1.1 + (idx % 3) * 0.7 : 0.9 + (idx % 2) * 0.6,
            speed: 0.00018 + (idx % 5) * 0.00005,
            purple: idx % 3 !== 0,
            phase: idx * 0.8,
        }));

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = rect.width || window.innerWidth;
            height = rect.height || (variant === 'hero' ? 280 : window.innerHeight);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        resize();
        window.addEventListener('resize', resize);

        const drawWaveRibbon = (
            baseY: number,
            amp: number,
            freq: number,
            speed: number,
            phase: number,
            stroke: string,
            lineWidth: number,
            glowColor: string,
            glowBlur: number
        ) => {
            ctx.save();
            ctx.beginPath();
            const step = isSmooth ? 8 : 14;
            for (let x = 0; x <= width + step; x += step) {
                const nx = x / Math.max(width, 1);
                const envelope = Math.sin(nx * Math.PI);
                const y =
                    baseY +
                    Math.sin(nx * freq + time * speed + phase) * amp * (0.45 + 0.55 * envelope) +
                    Math.cos(nx * (freq * 1.7) - time * speed * 0.65 + phase) * (amp * 0.32);
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lineWidth;
            ctx.shadowColor = glowColor;
            ctx.shadowBlur = glowBlur;
            ctx.stroke();
            ctx.restore();
        };

        const drawNode = (x: number, y: number, color: string, outerColor: string, pulse: number) => {
            ctx.save();
            const r = 10 + pulse * 10;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.strokeStyle = outerColor;
            ctx.lineWidth = 1.2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(x, y, r * 1.65, 0, Math.PI * 2);
            ctx.strokeStyle = outerColor;
            ctx.globalAlpha = 0.45;
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.globalAlpha = 1;
            ctx.beginPath();
            ctx.arc(x, y, 4.5 + pulse * 1.5, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.shadowColor = color;
            ctx.shadowBlur = 18;
            ctx.fill();
            ctx.restore();
        };

        const render = () => {
            ctx.clearRect(0, 0, width, height);
            const speedFactor = isSmooth ? 0.014 : 0.028;

            if (variant === 'hero') {
                // Fine purple mesh ribbons
                for (let i = 0; i < 6; i++) {
                    drawWaveRibbon(
                        height * (0.56 + (i - 2.5) * 0.028),
                        34 + i * 5,
                        5.2 + i * 0.15,
                        1.1,
                        i * 0.24,
                        `rgba(139, 92, 246, ${0.12 + i * 0.03})`,
                        1,
                        'rgba(139, 92, 246, 0.35)',
                        6
                    );
                }

                // Fine sand-beige mesh ribbons
                for (let i = 0; i < 4; i++) {
                    drawWaveRibbon(
                        height * (0.53 + (i - 1.5) * 0.022),
                        26 + i * 4,
                        4.1 + i * 0.12,
                        0.85,
                        2.1 + i * 0.2,
                        `rgba(232, 220, 196, ${0.14 + i * 0.04})`,
                        1,
                        'rgba(232, 220, 196, 0.3)',
                        6
                    );
                }

                // Primary glowing Electric Purple ribbon
                drawWaveRibbon(
                    height * 0.57,
                    44,
                    4.8,
                    1.15,
                    0.4,
                    '#8B5CF6',
                    2.6,
                    'rgba(139, 92, 246, 0.9)',
                    18
                );

                // Primary glowing Sand Beige ribbon
                drawWaveRibbon(
                    height * 0.52,
                    34,
                    3.9,
                    0.9,
                    2.2,
                    '#E8DCC4',
                    2.2,
                    'rgba(232, 220, 196, 0.8)',
                    14
                );

                // Pulsing signal nodes riding the waves
                const pulseA = (Math.sin(time * 2.4) + 1) / 2;
                const pulseB = (Math.cos(time * 2.1) + 1) / 2;
                const x1 = width * 0.42;
                const y1 =
                    height * 0.52 +
                    Math.sin(0.42 * 3.9 + time * 0.9 + 2.2) * 34 * 0.98 +
                    Math.cos(0.42 * 6.63 - time * 0.585 + 2.2) * 11;
                drawNode(x1, y1, '#E8DCC4', 'rgba(232, 220, 196, 0.35)', pulseA);

                const x2 = width * 0.69;
                const y2 =
                    height * 0.57 +
                    Math.sin(0.69 * 4.8 + time * 1.15 + 0.4) * 44 * 0.9 +
                    Math.cos(0.69 * 8.16 - time * 0.7475 + 0.4) * 14;
                drawNode(x2, y2, '#8B5CF6', 'rgba(139, 92, 246, 0.45)', pulseB);

                const x3 = width * 0.89;
                const y3 =
                    height * 0.42 + Math.sin(0.89 * 4.8 + time * 1.15 + 0.4) * 28;
                drawNode(x3, y3, '#A78BFA', 'rgba(139, 92, 246, 0.35)', pulseA);
            } else {
                // Subtle site-wide ambient waves for inner portals
                drawWaveRibbon(
                    height * 0.24,
                    26,
                    3.2,
                    0.55,
                    0.2,
                    'rgba(139, 92, 246, 0.16)',
                    1.4,
                    'rgba(139, 92, 246, 0.35)',
                    10
                );
                drawWaveRibbon(
                    height * 0.78,
                    28,
                    2.8,
                    0.45,
                    1.9,
                    'rgba(232, 220, 196, 0.11)',
                    1.2,
                    'rgba(232, 220, 196, 0.22)',
                    8
                );
            }

            // Floating glowing particles
            for (const p of particles) {
                if (isPlaying && !reducedMotion) {
                    p.x = (p.x + p.speed * (isSmooth ? 1 : 1.7)) % 1;
                }
                const px = p.x * width;
                const py = p.y * height + Math.sin(time * 1.4 + p.phase) * 12;
                const alpha = 0.25 + 0.55 * ((Math.sin(time * 2 + p.phase) + 1) / 2);
                ctx.beginPath();
                ctx.arc(px, py, p.r, 0, Math.PI * 2);
                ctx.fillStyle = p.purple
                    ? `rgba(139, 92, 246, ${alpha})`
                    : `rgba(232, 220, 196, ${alpha * 0.85})`;
                ctx.fill();
            }

            if (isPlaying && !reducedMotion) {
                time += speedFactor;
                rafId = requestAnimationFrame(render);
            }
        };

        render();

        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('resize', resize);
        };
    }, [variant, isPlaying, isSmooth]);

    if (variant === 'ambient') {
        return (
            <div
                aria-hidden="true"
                className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`}
            >
                <div className="el-dot-grid absolute inset-0 opacity-45" />
                <div className="el-orb-purple absolute -left-24 top-16 h-96 w-96 rounded-full" />
                <div className="el-orb-purple absolute -right-24 top-1/3 h-[28rem] w-[28rem] rounded-full opacity-75" />
                <div className="el-orb-beige absolute bottom-[-10rem] left-1/3 h-80 w-80 rounded-full" />
                <canvas ref={canvasRef} className="h-full w-full" />
            </div>
        );
    }

    return (
        <div className={`relative w-full overflow-hidden ${className}`}>
            {/* Status Pill */}
            <div className="pointer-events-none absolute left-4 top-2 z-10 sm:left-8">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#E8DCC4]/15 bg-[#14291D]/75 px-3 py-1 font-mono text-[10px] font-medium tracking-wider text-[#E8DCC4]/85 backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full bg-[#8B5CF6] el-live-dot" />
                    <span>
                        LIVE ANIMATION: REAL-TIME CAPITAL FLOW · {isPlaying ? 'ACTIVE' : 'PAUSED'}
                    </span>
                </span>
            </div>

            {/* Canvas */}
            <canvas
                ref={canvasRef}
                className="block h-[220px] w-full sm:h-[260px]"
                aria-label="Live animated capital flow waves"
            />

            {/* Interactive Playback Controls */}
            <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#E8DCC4]/18 bg-[#14291D]/80 px-2.5 py-1 text-[11px] font-medium text-[#E8DCC4]/90 backdrop-blur-md">
                <button
                    type="button"
                    onClick={() => setIsPlaying(true)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition-colors ${isPlaying ? 'bg-[#8B5CF6] text-white' : 'hover:text-white'
                        }`}
                >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Play</span>
                </button>
                <button
                    type="button"
                    onClick={() => setIsPlaying(false)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition-colors ${!isPlaying ? 'bg-[#8B5CF6] text-white' : 'hover:text-white'
                        }`}
                >
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Pause</span>
                </button>
                <span className="mx-0.5 h-3 w-px bg-[#E8DCC4]/20" aria-hidden="true" />
                <button
                    type="button"
                    onClick={() => setIsSmooth((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[#E8DCC4]/90 transition-colors hover:text-white"
                >
                    {isSmooth ? (
                        <Waves className="h-3 w-3 text-[#8B5CF6]" aria-hidden="true" />
                    ) : (
                        <Sparkles className="h-3 w-3 text-[#8B5CF6]" aria-hidden="true" />
                    )}
                    <span>{isSmooth ? 'Smooth' : 'Energetic'}</span>
                </button>
            </div>
        </div>
    );
}
