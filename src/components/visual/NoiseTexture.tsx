"use client";

import { useEffect, useRef, useMemo } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface NoiseTextureProps {
  className?: string;
  opacity?: number;
  scale?: number;
  animate?: boolean;
  speed?: number;
  blendMode?: GlobalCompositeOperation;
}

/**
 * NoiseTexture - Subtle film grain / noise overlay
 * Inspired by ThreeUI's "CRT" / "Mira CRT Wall" aesthetic
 * Canvas 2D - generates noise pattern once, optionally animates
 */
export function NoiseTexture({
  className = "",
  opacity = 0.025,
  scale = 1,
  animate = true,
  speed = 0.1,
  blendMode = "overlay",
}: NoiseTextureProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const noiseCacheRef = useRef<ImageData | null>(null);
  const frameRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { willReadFrequently: animate });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let cachedWidth = 0;
    let cachedHeight = 0;

    const generateNoise = (w: number, h: number) => {
      const imageData = ctx.createImageData(w, h);
      const data = imageData.data;

      for (let i = 0; i < data.length; i += 4) {
        const noise = Math.random() * 255;
        data[i] = noise;     // R
        data[i + 1] = noise; // G
        data[i + 2] = noise; // B
        data[i + 3] = 255;   // A
      }

      noiseCacheRef.current = imageData;
      cachedWidth = w;
      cachedHeight = h;
    };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) {
        const dpr = (window.devicePixelRatio || 1) * scale;
        const w = Math.ceil(rect.width * dpr);
        const h = Math.ceil(rect.height * dpr);

        canvas.width = w;
        canvas.height = h;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
        width = rect.width;
        height = rect.height;

        generateNoise(w, h);
      }
    };

    window.addEventListener("resize", resize);
    resize();

    if (prefersReducedMotion || !animate) {
      // Static noise
      const drawStatic = () => {
        if (noiseCacheRef.current) {
          ctx.putImageData(noiseCacheRef.current, 0, 0);
          ctx.globalAlpha = opacity;
          ctx.globalCompositeOperation = blendMode;
          ctx.fillRect(0, 0, width, height);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "source-over";
        }
      };
      drawStatic();
      return () => window.removeEventListener("resize", resize);
    }

    const animateNoise = () => {
      frameRef.current++;

      // Regenerate noise every N frames for animated effect
      // Lower frame rate = more performant
      if (frameRef.current % Math.max(2, Math.round(60 * speed)) === 0) {
        if (noiseCacheRef.current) {
          const data = noiseCacheRef.current.data;
          for (let i = 0; i < data.length; i += 4) {
            const noise = Math.random() * 255;
            data[i] = noise;
            data[i + 1] = noise;
            data[i + 2] = noise;
          }
        }
      }

      if (noiseCacheRef.current) {
        ctx.putImageData(noiseCacheRef.current, 0, 0);
        ctx.globalAlpha = opacity;
        ctx.globalCompositeOperation = blendMode;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }

      animationRef.current = requestAnimationFrame(animateNoise);
    };

    animateNoise();

    return () => {
      window.removeEventListener("resize", resize);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [opacity, scale, animate, speed, blendMode, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 -z-10 pointer-events-none ${className}`}
      aria-hidden="true"
      style={{ opacity: prefersReducedMotion ? 1 : undefined }}
    />
  );
}

/**
 * NoiseTextureStatic - Pre-generated static noise (better performance)
 * Generates once, never re-renders
 */
export function NoiseTextureStatic({
  className = "",
  opacity = 0.03,
  scale = 1,
  blendMode = "overlay",
}: Omit<NoiseTextureProps, "animate" | "speed">) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;

    const drawNoise = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;

      const dpr = (window.devicePixelRatio || 1) * scale;
      const w = Math.ceil(rect.width * dpr);
      const h = Math.ceil(rect.height * dpr);

      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      width = rect.width;
      height = rect.height;

      // Generate noise once
      const imageData = ctx.createImageData(w, h);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const noise = Math.random() * 255;
        data[i] = noise;
        data[i + 1] = noise;
        data[i + 2] = noise;
        data[i + 3] = 255;
      }

      ctx.putImageData(imageData, 0, 0);
      ctx.globalAlpha = opacity;
      ctx.globalCompositeOperation = blendMode;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    window.addEventListener("resize", drawNoise);
    drawNoise();

    return () => window.removeEventListener("resize", drawNoise);
  }, [opacity, scale, blendMode, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 -z-10 pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}

/**
 * GradientNoise - Radial gradient with subtle noise
 * Combines radial glow + noise texture for depth
 */
export function GradientNoise({
  className = "",
  color = "0, 82, 204",
  opacity = 0.06,
  noiseOpacity = 0.015,
  blendMode = "source-over",
}: {
  className?: string;
  color?: string;
  opacity?: number;
  noiseOpacity?: number;
  blendMode?: GlobalCompositeOperation;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;

    const draw = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;

      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.scale(dpr, dpr);
      width = rect.width;
      height = rect.height;

      // Radial gradient
      const gradient = ctx.createRadialGradient(
        width / 2, height / 2, 0,
        width / 2, height / 2, Math.max(width, height) / 1.5
      );
      gradient.addColorStop(0, `rgba(${color}, ${opacity})`);
      gradient.addColorStop(0.5, `rgba(${color}, ${opacity * 0.3})`);
      gradient.addColorStop(1, "transparent");

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Noise overlay
      if (noiseOpacity > 0) {
        const imageData = ctx.createImageData(width, height);
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
          const noise = Math.random() * 255;
          data[i] = noise;
          data[i + 1] = noise;
          data[i + 2] = noise;
          data[i + 3] = 255;
        }
        ctx.putImageData(imageData, 0, 0);
        ctx.globalAlpha = noiseOpacity;
        ctx.globalCompositeOperation = "overlay";
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
    };

    window.addEventListener("resize", draw);
    draw();

    return () => window.removeEventListener("resize", draw);
  }, [color, opacity, noiseOpacity, blendMode, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 -z-10 pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}