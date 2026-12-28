"use client";

import { LineGrid, LineGridStatic } from "./LineGrid";
import { ParticleField, ParticleFieldGentle } from "./ParticleField";
import { NoiseTexture, NoiseTextureStatic, GradientNoise } from "./NoiseTexture";

export interface VisualBackgroundProps {
  variant?: "hero" | "section" | "card" | "minimal" | "auth";
  className?: string;
  children?: React.ReactNode;
}

/**
 * VisualBackground - Composite background component
 * Combines multiple visual layers for depth
 *
 * Variants:
 * - hero: Grid + Particles + GradientNoise (landing hero)
 * - section: Static Grid + Gentle Particles (content sections)
 * - card: Noise only (card hover effects)
 * - minimal: Static grid only (performance)
 * - auth: GradientNoise + Gentle Particles (login/register)
 */
export function VisualBackground({
  variant = "section",
  className = "",
  children,
}: VisualBackgroundProps) {
  const isDark = typeof window !== "undefined"
    ? document.documentElement.classList.contains("dark")
    : false;

  const gridColor = isDark ? "255, 255, 255" : "0, 82, 204";
  const particleColor = isDark ? "77, 163, 255" : "0, 82, 204";
  const secondaryColor = isDark ? "0, 82, 204" : "77, 163, 255";

  const renderBackground = () => {
    switch (variant) {
      case "hero":
        return (
          <>
            <GradientNoise
              color={particleColor}
              opacity={isDark ? 0.08 : 0.05}
              noiseOpacity={isDark ? 0.02 : 0.01}
            />
            <LineGrid color={gridColor} opacity={isDark ? 0.025 : 0.02} gridSize={72} animate speed={0.08} />
            <ParticleField
              color={particleColor}
              secondaryColor={secondaryColor}
              particleCount={isDark ? 35 : 30}
              minSize={1}
              maxSize={2.5}
              speed={0.25}
              connectDistance={120}
              connectOpacity={isDark ? 0.06 : 0.04}
              mouseInteraction
            />
          </>
        );

      case "section":
        return (
          <>
            <GradientNoise
              color={particleColor}
              opacity={isDark ? 0.04 : 0.025}
              noiseOpacity={0.008}
            />
            <LineGridStatic color={gridColor} opacity={isDark ? 0.02 : 0.015} gridSize={80} />
            <ParticleFieldGentle
              color={particleColor}
              particleCount={isDark ? 20 : 15}
              minSize={1.5}
              maxSize={3}
              speed={0.1}
            />
          </>
        );

      case "card":
        return (
          <NoiseTextureStatic opacity={isDark ? 0.04 : 0.02} scale={1.5} blendMode="overlay" />
        );

      case "minimal":
        return (
          <LineGridStatic color={gridColor} opacity={isDark ? 0.015 : 0.01} gridSize={96} />
        );

      case "auth":
        return (
          <>
            <GradientNoise
              color={particleColor}
              opacity={isDark ? 0.06 : 0.04}
              noiseOpacity={isDark ? 0.015 : 0.01}
            />
            <ParticleFieldGentle
              color={particleColor}
              particleCount={18}
              minSize={1.5}
              maxSize={3.5}
              speed={0.12}
            />
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="absolute inset-0 -z-10 pointer-events-none">
        {renderBackground()}
      </div>
      {children}
    </div>
  );
}

/**
 * Individual layer exports for custom composition
 */
export { LineGrid, LineGridStatic } from "./LineGrid";
export { ParticleField, ParticleFieldGentle } from "./ParticleField";
export { NoiseTexture, NoiseTextureStatic, GradientNoise } from "./NoiseTexture";