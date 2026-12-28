"use client";

import { useEffect, useRef, useMemo } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface LineGridProps {
  className?: string;
  color?: string;
  opacity?: number;
  gridSize?: number;
  animate?: boolean;
  speed?: number;
}

/**
 * LineGrid - Subtle animated grid background
 * Inspired by ThreeUI's "Constellation Field" / "Interface Lines"
 * Canvas 2D - zero dependencies, lightweight
 */
export function LineGrid({
  className = "",
  color = "currentColor",
  opacity = 0.03,
  gridSize = 64,
  animate = true,
  speed = 0.15,
}: LineGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const timeRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  // Memoize color parsing
  const { r, g, b } = useMemo(() => {
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const computed = ctx.fillStyle;
    const match = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (match) return { r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]) };
    return { r: 0, g: 82, b: 204 }; // fallback accent-blue
  }, [color]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
        width = rect.width;
        height = rect.height;
        ctx.scale(dpr, dpr);
      }
    };

    window.addEventListener("resize", resize);
    resize();

    if (prefersReducedMotion || !animate) {
      // Static render only
      const drawStatic = () => {
        ctx.clearRect(0, 0, width, height);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;
        ctx.lineWidth = 1;

        for (let x = 0; x <= width; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = 0; y <= height; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      };
      drawStatic();
      return () => window.removeEventListener("resize", resize);
    }

    const animateGrid = () => {
      timeRef.current += speed * 0.016; // ~60fps normalized

      ctx.clearRect(0, 0, width, height);

      // Vertical lines with subtle wave
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;
      ctx.lineWidth = 1;

      const waveAmplitude = 8;
      const waveFrequency = 0.008;

      for (let x = 0; x <= width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        for (let y = 0; y <= height; y += 10) {
          const wave = Math.sin(y * waveFrequency + timeRef.current + x * 0.01) * waveAmplitude;
          ctx.lineTo(x + wave, y);
        }
        ctx.stroke();
      }

      // Horizontal lines
      for (let y = 0; y <= height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= width; x += 10) {
          const wave = Math.sin(x * waveFrequency + timeRef.current + y * 0.01) * waveAmplitude;
          ctx.lineTo(x, y + wave);
        }
        ctx.stroke();
      }

      animationRef.current = requestAnimationFrame(animateGrid);
    };

    animateGrid();

    return () => {
      window.removeEventListener("resize", resize);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [r, g, b, opacity, gridSize, animate, speed, prefersReducedMotion]);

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
 * LineGridVariant - Clean static grid (no animation)
 * Better for performance on low-end devices
 */
export function LineGridStatic({
  className = "",
  color = "currentColor",
  opacity = 0.025,
  gridSize = 64,
}: LineGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { r, g, b } = useMemo(() => {
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const computed = ctx.fillStyle;
    const match = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (match) return { r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]) };
    return { r: 0, g: 82, b: 204 };
  }, [color]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
        ctx.scale(dpr, dpr);

        ctx.clearRect(0, 0, rect.width, rect.height);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;
        ctx.lineWidth = 1;

        for (let x = 0; x <= rect.width; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, rect.height);
          ctx.stroke();
        }
        for (let y = 0; y <= rect.height; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(rect.width, y);
          ctx.stroke();
        }
      }
    };

    window.addEventListener("resize", resize);
    resize();

    return () => window.removeEventListener("resize", resize);
  }, [r, g, b, opacity, gridSize]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 -z-10 pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}