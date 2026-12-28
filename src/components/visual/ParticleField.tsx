"use client";

import { useEffect, useRef, useMemo } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  life: number;
  hue: number;
}

interface ParticleFieldProps {
  className?: string;
  particleCount?: number;
  color?: string;
  secondaryColor?: string;
  minSize?: number;
  maxSize?: number;
  speed?: number;
  connectDistance?: number;
  connectOpacity?: number;
  mouseInteraction?: boolean;
  repelRadius?: number;
  repelForce?: number;
}

const DEFAULT_COLOR = "0, 82, 204";      // accent-blue
const DEFAULT_SECONDARY = "77, 163, 255"; // accent-blue-light

export function ParticleField({
  className = "",
  particleCount = 40,
  color = DEFAULT_COLOR,
  secondaryColor = DEFAULT_SECONDARY,
  minSize = 1,
  maxSize = 3,
  speed = 0.3,
  connectDistance = 140,
  connectOpacity = 0.08,
  mouseInteraction = true,
  repelRadius = 180,
  repelForce = 0.6,
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const particlesRef = useRef<Particle[]>([]);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const prefersReducedMotion = useReducedMotion();

  const [r1, g1, b1] = useMemo(() => color.split(",").map(Number), [color]);
  const [r2, g2, b2] = useMemo(() => secondaryColor.split(",").map(Number), [secondaryColor]);

  // Initialize particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.parentElement?.getBoundingClientRect();
    const width = rect?.width || 800;
    const height = rect?.height || 600;

    particlesRef.current = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * speed * 0.5,
      vy: (Math.random() - 0.5) * speed * 0.5 - 0.1,
      size: minSize + Math.random() * (maxSize - minSize),
      opacity: 0.15 + Math.random() * 0.25,
      life: 1,
      hue: Math.random() > 0.6 ? 1 : 0, // 0 = primary, 1 = secondary
    }));
  }, [particleCount, minSize, maxSize, speed]);

  // Mouse tracking
  useEffect(() => {
    if (!mouseInteraction) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
    };

    const handleLeave = () => {
      mouseRef.current.x = -9999;
      mouseRef.current.y = -9999;
    };

    canvas.addEventListener("mousemove", handleMove);
    canvas.addEventListener("mouseleave", handleLeave);

    return () => {
      canvas.removeEventListener("mousemove", handleMove);
      canvas.removeEventListener("mouseleave", handleLeave);
    };
  }, [mouseInteraction]);

  // Animation loop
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

    if (prefersReducedMotion) {
      // Static render - just draw particles once
      const drawStatic = () => {
        ctx.clearRect(0, 0, width, height);
        particlesRef.current.forEach((p) => {
          const r = p.hue === 0 ? r1 : r2;
          const g = p.hue === 0 ? g1 : g2;
          const b = p.hue === 0 ? b1 : b2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.opacity})`;
          ctx.fill();
        });
      };
      drawStatic();
      return () => window.removeEventListener("resize", resize);
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Update and draw particles
      particlesRef.current.forEach((p) => {
        // Mouse repel
        if (mouseInteraction) {
          const dx = p.x - mouseRef.current.x;
          const dy = p.y - mouseRef.current.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < repelRadius && dist > 0) {
            const force = (repelRadius - dist) / repelRadius * repelForce;
            p.vx += (dx / dist) * force * 0.5;
            p.vy += (dy / dist) * force * 0.5;
          }
        }

        // Physics
        p.x += p.vx;
        p.y += p.vy;

        // Boundary wrap with fade
        const margin = 50;
        if (p.x < -margin) { p.x = width + margin; p.y = Math.random() * height; }
        if (p.x > width + margin) { p.x = -margin; p.y = Math.random() * height; }
        if (p.y < -margin) { p.y = height + margin; p.x = Math.random() * width; }
        if (p.y > height + margin) { p.y = -margin; p.x = Math.random() * width; }

        // Velocity decay
        p.vx *= 0.995;
        p.vy *= 0.995;
        p.vy -= 0.002; // subtle gravity

        // Draw particle
        const r = p.hue === 0 ? r1 : r2;
        const g = p.hue === 0 ? g1 : g2;
        const b = p.hue === 0 ? b1 : b2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.opacity})`;
        ctx.fill();
      });

      // Draw connections
      if (connectOpacity > 0) {
        for (let i = 0; i < particlesRef.current.length; i++) {
          for (let j = i + 1; j < particlesRef.current.length; j++) {
            const p1 = particlesRef.current[i];
            const p2 = particlesRef.current[j];
            const dx = p1.x - p2.x;
            const dy = p1.y - p2.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < connectDistance) {
              const alpha = (1 - dist / connectDistance) * connectOpacity;
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.strokeStyle = `rgba(${r1}, ${g1}, ${b1}, ${alpha})`;
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
          }
        }
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", resize);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [
    r1, g1, b1, r2, g2, b2,
    speed, connectDistance, connectOpacity,
    mouseInteraction, repelRadius, repelForce,
    prefersReducedMotion
  ]);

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
 * ParticleFieldGentle - Fewer particles, no connections, gentler motion
 * Better for hero sections where content readability is priority
 */
export function ParticleFieldGentle({
  className = "",
  particleCount = 18,
  color = DEFAULT_COLOR,
  minSize = 1.5,
  maxSize = 4,
  speed = 0.15,
}: Omit<ParticleFieldProps, "connectDistance" | "connectOpacity" | "mouseInteraction">) {
  return (
    <ParticleField
      className={className}
      particleCount={particleCount}
      color={color}
      minSize={minSize}
      maxSize={maxSize}
      speed={speed}
      connectDistance={0}
      connectOpacity={0}
      mouseInteraction={false}
    />
  );
}