"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type BurstItem = {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  spin: number;
  icon: "heart" | "blush";
  delay: number;
};

type UpgradeKey = "vibeCodin" | "chatgpt" | "unemployment";

type Upgrade = {
  key: UpgradeKey;
  label: string;
  description: string;
  baseCost: number;
  multiplierBoost: number;
};

const HEARTS = ["❤️", "💖", "💘", "💕"];
const BLUSH = ["😊", "🥰", "☺️", "😚"];
const UPGRADES: Upgrade[] = [
  {
    key: "vibeCodin",
    label: "vibe codin",
    description: "Code in the zone and click stronger.",
    baseCost: 18,
    multiplierBoost: 0.25,
  },
  {
    key: "chatgpt",
    label: "chatgpt",
    description: "AI boost for cleaner, faster taps.",
    baseCost: 55,
    multiplierBoost: 0.65,
  },
  {
    key: "unemployment",
    label: "unemployment",
    description: "Full-time clicking commitment.",
    baseCost: 140,
    multiplierBoost: 1.4,
  },
];

export default function Home() {
  const [burstItems, setBurstItems] = useState<BurstItem[]>([]);
  const [isPulsing, setIsPulsing] = useState(false);
  const avatarSources = ["/shuyang.jpg", "/shuyang.jpeg", "/shuyang.png", "/shuyang.webp"];
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [score, setScore] = useState(0);
  const [owned, setOwned] = useState<Record<UpgradeKey, number>>({
    vibeCodin: 0,
    chatgpt: 0,
    unemployment: 0,
  });
  const idRef = useRef(0);
  const timeoutRef = useRef<number[]>([]);

  const multiplier = useMemo(() => {
    const bonus = UPGRADES.reduce((total, upgrade) => {
      return total + owned[upgrade.key] * upgrade.multiplierBoost;
    }, 0);
    return 1 + bonus;
  }, [owned]);

  useEffect(() => {
    return () => {
      timeoutRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const popLove = (x: number, y: number, count = 18) => {
    const next: BurstItem[] = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const speed = 60 + Math.random() * 120;

      return {
        id: ++idRef.current,
        x,
        y,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed - 120,
        spin: -22 + Math.random() * 44,
        icon: i % 3 === 0 ? "blush" : "heart",
        delay: Math.random() * 0.12,
      };
    });

    setBurstItems((prev) => [...prev, ...next]);
    setIsPulsing(true);

    const stopPulse = window.setTimeout(() => setIsPulsing(false), 640);
    const clearBurst = window.setTimeout(() => {
      setBurstItems((prev) => prev.filter((item) => !next.some((n) => n.id === item.id)));
    }, 1500);

    timeoutRef.current.push(stopPulse, clearBurst);
  };

  const getUpgradeCost = (upgrade: Upgrade) => {
    const timesBought = owned[upgrade.key];
    return Math.round(upgrade.baseCost * Math.pow(1.55, timesBought));
  };

  const handleMainClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const clickValue = Number(multiplier.toFixed(2));
    const burstCount = Math.min(36, 16 + Math.floor(multiplier * 4));
    setScore((prev) => Number((prev + clickValue).toFixed(2)));
    popLove(rect.left + rect.width / 2, rect.top + rect.height / 2, burstCount);
  };

  const handleBuyUpgrade = (upgrade: Upgrade) => {
    const cost = getUpgradeCost(upgrade);
    if (score < cost) {
      return;
    }

    setScore((prev) => Number((prev - cost).toFixed(2)));
    setOwned((prev) => ({
      ...prev,
      [upgrade.key]: prev[upgrade.key] + 1,
    }));
  };

  return (
    <main className="love-page">
      <div className="glow-orb glow-orb-left" aria-hidden="true" />
      <div className="glow-orb glow-orb-right" aria-hidden="true" />

      <div className="game-layout">
        <section className="love-card clicker-card">
          <div className="orbit-ring" aria-hidden="true">
            <span className="orbit-heart orbit-heart-1">💖</span>
            <span className="orbit-heart orbit-heart-2">❤️</span>
            <span className="orbit-heart orbit-heart-3">💕</span>
            <span className="orbit-heart orbit-heart-4">💘</span>
          </div>

          <p className="love-kicker">click me</p>
          <h1 className="love-title">shuyang clicker</h1>
          <p className="counter-label">love points</p>
          <div className="counter-planet">
            <p className="counter-value">{score.toFixed(2)}</p>

            <div className="counter-person">
              {avatarBroken ? <span className="avatar-fallback">shuyang</span> : null}
              <img
                className={`counter-avatar ${avatarBroken ? "is-hidden" : ""}`}
                src={avatarSources[avatarIndex]}
                alt="Shuyang"
                onError={() => {
                  if (avatarIndex < avatarSources.length - 1) {
                    setAvatarIndex((prev) => prev + 1);
                  } else {
                    setAvatarBroken(true);
                  }
                }}
              />
            </div>
          </div>
          <p className="multiplier-value">x{multiplier.toFixed(2)} multiplier</p>
          <button
            className={`shuyang-button ${isPulsing ? "is-pulsing" : ""}`}
            onClick={handleMainClick}
          >
            shuyang
          </button>
        </section>

        <aside className="love-card shop-side">
          <p className="love-kicker">shop</p>
          <h2 className="shop-title">upgrade your click</h2>
          <div className="shop-list">
            {UPGRADES.map((upgrade) => {
              const cost = getUpgradeCost(upgrade);
              const canAfford = score >= cost;
              return (
                <button
                  key={upgrade.key}
                  className={`shop-item ${canAfford ? "can-buy" : "cannot-buy"}`}
                  onClick={() => handleBuyUpgrade(upgrade)}
                  disabled={!canAfford}
                >
                  <span className="item-title">{upgrade.label}</span>
                  <span className="item-description">{upgrade.description}</span>
                  <span className="item-meta">
                    +{upgrade.multiplierBoost.toFixed(2)}x | owned: {owned[upgrade.key]} | cost: {cost.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      <div className="burst-layer" aria-hidden="true">
        {burstItems.map((item) => {
          const glyphPool = item.icon === "heart" ? HEARTS : BLUSH;
          return (
            <span
              key={item.id}
              className={`burst-item ${item.icon}`}
              style={
                {
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  "--dx": `${item.dx}px`,
                  "--dy": `${item.dy}px`,
                  "--spin": `${item.spin}deg`,
                  animationDelay: `${item.delay}s`,
                } as React.CSSProperties
              }
            >
              {glyphPool[item.id % glyphPool.length]}
            </span>
          );
        })}
      </div>
    </main>
  );
}
