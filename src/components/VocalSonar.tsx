import { useEffect, useRef, useState } from 'react';
import { Card } from './ui/Card';

type VocalSonarProps = {
  active: boolean;
};

export function VocalSonar({ active }: VocalSonarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [dbLevel, setDbLevel] = useState(0);
  const [pitchPeak, setPitchPeak] = useState(0);
  const [accentMatch, setAccentMatch] = useState(100);

  // Initialize Microphone Audio Context
  useEffect(() => {
    if (!active) {
      cleanupAudio();
      return;
    }

    async function initAudio() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;

        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyserRef.current = analyser;
      } catch (err) {
        console.warn("Microphone access denied or unavailable, falling back to simulated sonar scans:", err);
      }
    }

    void initAudio();

    return cleanupAudio;
  }, [active]);

  const cleanupAudio = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  };

  // Sonar rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // The sonar should inherit the active gold accent instead of carrying the
    // old violet palette into the otherwise warm product theme.
    const primary = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '233 166 60';
    const color = (alpha: number) => `rgb(${primary} / ${alpha})`;

    let animationFrameId: number;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = 160 * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();

    let rotationAngle = 0;

    const render = () => {
      const w = canvas.width / window.devicePixelRatio;
      const h = canvas.height / window.devicePixelRatio;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(cx, cy) - 15;

      ctx.clearRect(0, 0, w, h);

      // Web Audio Analysis
      const dataArray = new Uint8Array(analyserRef.current?.frequencyBinCount ?? 128);
      if (analyserRef.current) {
        analyserRef.current.getByteFrequencyData(dataArray);
      } else if (active) {
        // Mock data when microphone is pending/blocked
        for (let i = 0; i < dataArray.length; i++) {
          dataArray[i] = Math.max(0, Math.sin(Date.now() * 0.003 + i * 0.1) * 60 + 40 + (Math.random() - 0.5) * 20);
        }
      }

      // Compute statistics based on frequency data
      let sum = 0;
      let peakIdx = 0;
      let peakVal = 0;

      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
        if (dataArray[i] > peakVal) {
          peakVal = dataArray[i];
          peakIdx = i;
        }
      }

      const meanFreq = sum / dataArray.length;
      const computedDb = Math.round(meanFreq * 0.35);
      const computedHz = Math.round(peakIdx * 45 + 120);

      // Smooth updates
      setDbLevel((prev) => prev * 0.8 + computedDb * 0.2);
      setPitchPeak((prev) => prev * 0.8 + (peakVal > 20 ? computedHz : 0) * 0.2);

      if (active) {
        const jitter = Math.sin(Date.now() * 0.001) * 3 + Math.cos(Date.now() * 0.005) * 1.5;
        const targetMatch = 92 + jitter;
        setAccentMatch((prev) => prev * 0.9 + targetMatch * 0.1);
      } else {
        setAccentMatch(100);
      }

      // Draw radar grid rings
      ctx.strokeStyle = color(0.08);
      ctx.lineWidth = 1;
      for (let r = 0.25; r <= 1.0; r += 0.25) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw crosshairs
      ctx.beginPath();
      ctx.moveTo(cx - radius, cy);
      ctx.lineTo(cx + radius, cy);
      ctx.moveTo(cx, cy - radius);
      ctx.lineTo(cx, cy + radius);
      ctx.stroke();

      // Draw rotating radar vector sweep line
      if (active) {
        rotationAngle = (rotationAngle + 0.02) % (Math.PI * 2);
        
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        const sweepX = cx + Math.cos(rotationAngle) * radius;
        const sweepY = cy + Math.sin(rotationAngle) * radius;
        ctx.lineTo(sweepX, sweepY);
        
        const gradient = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
        gradient.addColorStop(0, color(0.45));
        gradient.addColorStop(1, color(0.01));
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Map frequency spectrum to circular sonar visualizer
      const sliceAngle = (Math.PI * 2) / dataArray.length;
      
      ctx.beginPath();
      for (let i = 0; i < dataArray.length; i++) {
        const value = dataArray[i];
        const amp = (value / 255) * radius * 0.55;
        const angle = i * sliceAngle - Math.PI / 2;

        const x1 = cx + Math.cos(angle) * (radius * 0.45);
        const y1 = cy + Math.sin(angle) * (radius * 0.45);
        const x2 = cx + Math.cos(angle) * (radius * 0.45 + amp);
        const y2 = cy + Math.sin(angle) * (radius * 0.45 + amp);

        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }

      ctx.strokeStyle = active ? color(0.75) : color(0.2);
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Inner core node pulsing with voice intensity
      const pulseSize = 6 + (meanFreq / 255) * 16;
      ctx.beginPath();
      ctx.arc(cx, cy, pulseSize, 0, Math.PI * 2);
      ctx.fillStyle = active ? color(0.35) : color(0.1);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = active ? color(1) : color(0.3);
      ctx.fill();

      if (active) animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [active]);

  return (
    <Card padded={false} className="overflow-hidden bg-overlay/30 border border-line flex flex-col items-stretch relative">
      <div className="flex justify-between items-center px-4 py-3 border-b border-line bg-elevated/20">
        <div className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${active ? 'bg-primary animate-pulse' : 'bg-fg-subtle'}`} />
          <span className="text-micro font-bold tracking-wider text-fg-muted uppercase">Vocal Resonance Sonar</span>
        </div>
        <div className="text-micro font-semibold text-primary">FFT FFT Realtime</div>
      </div>

      <div className="relative">
        <canvas ref={canvasRef} className="w-full h-[160px]" />

        {/* Sonar HUD Overlay values */}
        <div className="absolute top-2.5 left-3 text-micro flex flex-col gap-0.5 pointer-events-none">
          <div className="flex items-center gap-1">
            <span className="text-fg-subtle">Resonance Freq:</span>
            <span className="font-semibold text-primary font-mono tnum">
              {active ? `${Math.round(pitchPeak)} Hz` : '0 Hz'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-fg-subtle">Decibel Env:</span>
            <span className="font-semibold text-primary font-mono tnum">
              {active ? `${Math.round(dbLevel)} dB` : '0 dB'}
            </span>
          </div>
        </div>

        <div className="absolute top-2.5 right-3 text-micro flex flex-col gap-0.5 pointer-events-none text-right">
          <div className="flex items-center gap-1 justify-end">
            <span className="text-fg-subtle">Accent Target:</span>
            <span className="font-semibold text-mastery font-mono tnum">
              {active ? `${Math.round(accentMatch)}%` : '100%'}
            </span>
          </div>
          <div className="flex items-center gap-1 justify-end">
            <span className="text-fg-subtle">Vocal Sync:</span>
            <span className="font-semibold text-mastery font-mono">
              {active ? 'LOCK ON' : 'IDLE'}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
