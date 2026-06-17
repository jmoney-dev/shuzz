"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hue: number;
  life: number;
  size: number;
};

type Pulse = {
  x: number;
  y: number;
  age: number;
  force: number;
};

type UpgradeKey = "wave" | "chorus" | "cover" | "flood";

type Upgrade = {
  key: UpgradeKey;
  label: string;
  cost: number;
  click: number;
  passive: number;
  layer: number;
};

const PARTICLE_COUNT = 220;
const UPGRADES: Upgrade[] = [
  { key: "wave", label: "wave", cost: 18, click: 0.35, passive: 0.05, layer: 1 },
  { key: "chorus", label: "chorus", cost: 70, click: 0.9, passive: 0.22, layer: 2 },
  { key: "cover", label: "cover", cost: 180, click: 1.8, passive: 0.65, layer: 3 },
  { key: "flood", label: "flood", cost: 520, click: 4.4, passive: 1.8, layer: 5 },
];

const makeParticle = (width: number, height: number, index: number): Particle => ({
  x: Math.random() * width,
  y: Math.random() * height,
  vx: Math.sin(index * 12.9898) * 0.8,
  vy: Math.cos(index * 78.233) * 0.8,
  hue: (index * 29) % 360,
  life: Math.random(),
  size: 0.9 + Math.random() * 3.4,
});

const getCost = (upgrade: Upgrade, owned: number) => Math.round(upgrade.cost * Math.pow(1.62, owned));

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const pulsesRef = useRef<Pulse[]>([]);
  const energyRef = useRef(0.26);
  const scoreRef = useRef(0);
  const clickPowerRef = useRef(1);
  const passiveRef = useRef(0);
  const layerRef = useRef(1);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [score, setScore] = useState(0);
  const [owned, setOwned] = useState<Record<UpgradeKey, number>>({
    wave: 0,
    chorus: 0,
    cover: 0,
    flood: 0,
  });

  const stats = useMemo(() => {
    return UPGRADES.reduce(
      (total, upgrade) => {
        const count = owned[upgrade.key];
        total.click += count * upgrade.click;
        total.passive += count * upgrade.passive;
        total.layers += count * upgrade.layer;
        return total;
      },
      { click: 1, passive: 0, layers: 1 },
    );
  }, [owned]);

  useEffect(() => {
    clickPowerRef.current = stats.click;
    passiveRef.current = stats.passive;
    layerRef.current = stats.layers;
  }, [stats]);

  useEffect(() => {
    const img = new window.Image();
    img.src = "/kkb.png";
    img.onload = () => {
      imageRef.current = img;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const passive = passiveRef.current;
      if (passive <= 0) {
        return;
      }

      scoreRef.current = Number((scoreRef.current + passive).toFixed(2));
      energyRef.current = Math.min(2.2, energyRef.current + passive * 0.012);
      setScore(scoreRef.current);
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d", { alpha: false });
    if (!context) {
      return;
    }

    let width = 0;
    let height = 0;
    let frame = 0;
    let raf = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      particlesRef.current = Array.from({ length: PARTICLE_COUNT }, (_, index) =>
        makeParticle(width, height, index),
      );
    };

    const drawVeil = (time: number, layers: number) => {
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, `hsl(${(time * 18 + layers * 12 + 315) % 360} 95% 8%)`);
      gradient.addColorStop(0.22, `hsl(${(time * 31 + 168) % 360} 100% 14%)`);
      gradient.addColorStop(0.48, `hsl(${(time * 23 + 52) % 360} 96% 10%)`);
      gradient.addColorStop(0.72, `hsl(${(time * 39 + 220) % 360} 95% 13%)`);
      gradient.addColorStop(1, `hsl(${(time * 15 + 285) % 360} 90% 7%)`);
      context.globalCompositeOperation = "source-over";
      context.globalAlpha = 0.13;
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
      context.globalAlpha = 1;
    };

    const drawWaves = (time: number, energy: number, layers: number) => {
      const bands = Math.min(34, 13 + layers);
      context.globalCompositeOperation = "lighter";

      for (let band = 0; band < bands; band += 1) {
        const hue = (time * (30 + band * 0.8) + band * 23 + energy * 160) % 360;
        const amplitude = height * (0.035 + band * 0.0028) + energy * 62;
        const yBase = height * ((band + 0.7) / (bands + 1));

        context.beginPath();
        for (let x = -60; x <= width + 60; x += 12) {
          const y =
            yBase +
            Math.sin(x * 0.0048 + time * (0.8 + band * 0.035)) * amplitude +
            Math.sin(x * 0.014 - time * (1.6 + band * 0.016) + band * 0.8) * amplitude * 0.48 +
            Math.cos(x * 0.027 + time * 0.7 + band) * amplitude * 0.16;

          if (x === -60) {
            context.moveTo(x, y);
          } else {
            context.lineTo(x, y);
          }
        }

        context.strokeStyle = `hsla(${hue} 100% ${54 + energy * 13}% / ${0.13 + energy * 0.08})`;
        context.lineWidth = 2.2 + (band % 7) * 1.1 + energy * 6 + layers * 0.08;
        context.stroke();
      }
    };

    const drawAlbumFragments = (time: number, energy: number, layers: number) => {
      const img = imageRef.current;
      if (!img) {
        return;
      }

      const copies = Math.min(22, 5 + Math.floor(layers * 0.9));
      context.globalCompositeOperation = "screen";

      for (let i = 0; i < copies; i += 1) {
        const orbit = time * (0.22 + i * 0.011) + i * 1.7;
        const x = width * (0.5 + Math.sin(orbit * 1.31) * 0.52);
        const y = height * (0.5 + Math.cos(orbit * 0.93) * 0.45);
        const size = 74 + ((i * 29) % 150) + energy * 56;
        const alpha = 0.08 + energy * 0.05 + (i % 3) * 0.025;

        context.save();
        context.globalAlpha = Math.min(0.34, alpha);
        context.translate(x, y);
        context.rotate(Math.sin(orbit) * 0.28);
        context.drawImage(img, -size / 2, -size / 2, size, size);
        context.restore();
      }
      context.globalAlpha = 1;
    };

    const drawInterference = (time: number, energy: number, layers: number) => {
      context.globalCompositeOperation = "difference";
      const rings = Math.min(90, 38 + layers * 2);

      for (let i = 0; i < rings; i += 1) {
        const x = ((Math.sin(time * 0.39 + i * 1.91) + 1) * width) / 2;
        const y = ((Math.cos(time * 0.44 + i * 2.13) + 1) * height) / 2;
        const radius = 18 + ((i * 19 + frame * 0.9) % 210) + energy * 90;

        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.strokeStyle = `hsla(${(time * 52 + i * 17) % 360} 100% 68% / ${0.028 + energy * 0.055})`;
        context.lineWidth = 1.2 + energy * 2.6 + (i % 4) * 0.4;
        context.stroke();
      }
    };

    const drawParticles = (time: number, energy: number, layers: number) => {
      const particles = particlesRef.current;
      const pulses = pulsesRef.current;
      context.globalCompositeOperation = "screen";

      for (const particle of particles) {
        const angle =
          Math.sin(particle.y * 0.008 + time * 0.9) +
          Math.cos(particle.x * 0.007 - time * 1.1) +
          Math.sin((particle.x + particle.y) * 0.004 + time * 0.63);

        particle.vx += Math.cos(angle * Math.PI) * (0.018 + energy * 0.04 + layers * 0.0008);
        particle.vy += Math.sin(angle * Math.PI) * (0.018 + energy * 0.04 + layers * 0.0008);

        for (const pulse of pulses) {
          const dx = particle.x - pulse.x;
          const dy = particle.y - pulse.y;
          const distance = Math.max(18, Math.hypot(dx, dy));
          const influence = Math.max(0, 1 - distance / (170 + pulse.age * 9));
          particle.vx += (dx / distance) * influence * pulse.force;
          particle.vy += (dy / distance) * influence * pulse.force;
        }

        if (pointerRef.current.active) {
          const dx = particle.x - pointerRef.current.x;
          const dy = particle.y - pointerRef.current.y;
          const distance = Math.max(24, Math.hypot(dx, dy));
          const pull = Math.max(0, 1 - distance / 420);
          particle.vx -= (dx / distance) * pull * 0.2;
          particle.vy -= (dy / distance) * pull * 0.2;
        }

        particle.vx *= 0.984;
        particle.vy *= 0.984;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life += 0.007 + energy * 0.009;

        if (particle.x < -80) particle.x = width + 80;
        if (particle.x > width + 80) particle.x = -80;
        if (particle.y < -80) particle.y = height + 80;
        if (particle.y > height + 80) particle.y = -80;

        const hue = (particle.hue + time * 44 + particle.life * 130) % 360;
        context.beginPath();
        context.arc(
          particle.x,
          particle.y,
          particle.size + Math.sin(particle.life * Math.PI * 2) * 1.2 + energy * 3.2,
          0,
          Math.PI * 2,
        );
        context.fillStyle = `hsla(${hue} 100% ${58 + Math.sin(particle.life * 5) * 18}% / ${0.22 + energy * 0.34})`;
        context.fill();
      }
    };

    const drawPulses = (energy: number) => {
      context.globalCompositeOperation = "lighter";
      pulsesRef.current = pulsesRef.current
        .map((pulse) => ({ ...pulse, age: pulse.age + 1, force: pulse.force * 0.968 }))
        .filter((pulse) => pulse.age < 82);

      for (const pulse of pulsesRef.current) {
        const radius = pulse.age * (6 + energy * 4.8);
        context.beginPath();
        context.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
        context.strokeStyle = `hsla(${(pulse.age * 9 + scoreRef.current * 5) % 360} 100% 72% / ${Math.max(
          0,
          0.5 - pulse.age * 0.006,
        )})`;
        context.lineWidth = 3 + energy * 8;
        context.stroke();
      }
    };

    const draw = () => {
      frame += 1;
      const time = frame / 60;
      energyRef.current = Math.max(0.2, energyRef.current * 0.994);
      const energy = energyRef.current;
      const layers = layerRef.current;

      drawVeil(time, layers);
      drawAlbumFragments(time, energy, layers);
      drawWaves(time, energy, layers);
      drawInterference(time, energy, layers);
      drawPulses(energy);
      drawParticles(time, energy, layers);

      raf = window.requestAnimationFrame(draw);
    };

    resize();
    context.fillStyle = "#050507";
    context.fillRect(0, 0, window.innerWidth, window.innerHeight);
    draw();

    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const addPulse = (x: number, y: number, force = 1) => {
    pulsesRef.current.push({ x, y, age: 0, force });
    energyRef.current = Math.min(2.25, energyRef.current + 0.17 * force);
    scoreRef.current = Number((scoreRef.current + force * clickPowerRef.current).toFixed(2));
    setScore(scoreRef.current);
  };

  const buyUpgrade = (upgrade: Upgrade) => {
    const cost = getCost(upgrade, owned[upgrade.key]);
    if (scoreRef.current < cost) {
      energyRef.current = Math.min(2.25, energyRef.current + 0.12);
      return;
    }

    scoreRef.current = Number((scoreRef.current - cost).toFixed(2));
    setScore(scoreRef.current);
    setOwned((current) => ({ ...current, [upgrade.key]: current[upgrade.key] + 1 }));
    const burstAngle = scoreRef.current * 0.071 + owned[upgrade.key] * 1.9;
    pulsesRef.current.push({
      x: window.innerWidth * (0.5 + Math.sin(burstAngle) * 0.25),
      y: window.innerHeight * (0.5 + Math.cos(burstAngle * 1.27) * 0.25),
      age: 0,
      force: 2.8,
    });
    energyRef.current = 2.25;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    pointerRef.current.x = event.clientX;
    pointerRef.current.y = event.clientY;

    if (pointerRef.current.active && Math.random() > 0.82) {
      addPulse(event.clientX, event.clientY, 0.18);
    }
  };

  const handlePointerUp = () => {
    pointerRef.current.active = false;
  };

  return (
    <main
      className="sensory-stage"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <canvas ref={canvasRef} className="sensory-canvas" aria-label="Interactive colour field" />

      <button
        className="album-click"
        aria-label="Generate colour"
        onPointerDown={(event) => {
          pointerRef.current = { x: event.clientX, y: event.clientY, active: true };
          addPulse(event.clientX, event.clientY, 1);
        }}
      />

      <div className="score-readout" aria-live="polite">
        <strong>{Math.floor(score)}</strong>
        <span>{stats.passive.toFixed(1)}/s</span>
      </div>

      <div className="upgrade-strip" aria-label="Upgrades">
        {UPGRADES.map((upgrade) => {
          const cost = getCost(upgrade, owned[upgrade.key]);
          const canBuy = score >= cost;
          return (
            <button
              key={upgrade.key}
              className="upgrade-node"
              data-ready={canBuy}
              onClick={() => buyUpgrade(upgrade)}
              aria-label={`${upgrade.label}, cost ${cost}`}
            >
              <span>{upgrade.label}</span>
              <small>{cost}</small>
            </button>
          );
        })}
      </div>
    </main>
  );
}
