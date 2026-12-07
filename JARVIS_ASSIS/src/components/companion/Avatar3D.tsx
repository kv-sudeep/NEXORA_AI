/**
 * Avatar3D.tsx — Futuristic 3D Holographic Humanoid AI Avatar
 * Built with Three.js (@react-three/fiber) for real-time lip-sync driven by speech amplitude/cadence,
 * natural eye tracking & blinking, brow expressions, listening/thinking animations,
 * configurable appearance themes, full-screen conversation mode, and minimized PiP support.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type AvatarState = "idle" | "listening" | "thinking" | "speaking" | "error";
export type AvatarTheme = "cyan" | "gold" | "violet" | "emerald";

const THEME_COLORS: Record<AvatarTheme, { primary: string; secondary: string; core: string }> = {
  cyan:    { primary: "#00f0ff", secondary: "#2563eb", core: "#082f49" },
  gold:    { primary: "#fbbf24", secondary: "#ea580c", core: "#451a03" },
  violet:  { primary: "#c084fc", secondary: "#7c3aed", core: "#2e1065" },
  emerald: { primary: "#34d399", secondary: "#059669", core: "#022c22" },
};

interface HeadRigProps {
  avatarState: AvatarState;
  speechLevelRef: React.MutableRefObject<number>;
  theme: AvatarTheme;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}

function HumanoidHoloRig({ avatarState, speechLevelRef, theme, pointerRef }: HeadRigProps) {
  const palette = THEME_COLORS[theme];
  const groupRef = useRef<THREE.Group>(null);
  const jawRef = useRef<THREE.Group>(null);
  const upperLipRef = useRef<THREE.Mesh>(null);
  const lowerLipRef = useRef<THREE.Mesh>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const leftBrowRef = useRef<THREE.Mesh>(null);
  const rightBrowRef = useRef<THREE.Mesh>(null);
  const haloOuterRef = useRef<THREE.Mesh>(null);
  const haloInnerRef = useRef<THREE.Mesh>(null);
  const blinkStateRef = useRef({ nextBlinkAt: 2.5, closingUntil: 0 });

  const wireMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: palette.primary,
        wireframe: true,
        transparent: true,
        opacity: 0.24,
      }),
    [palette.primary],
  );

  const skinMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: palette.core,
        emissive: palette.secondary,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.65,
        transparent: true,
        opacity: 0.88,
      }),
    [palette.core, palette.secondary],
  );

  const glowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: palette.primary,
        transparent: true,
        opacity: 0.92,
      }),
    [palette.primary],
  );

  useEffect(() => {
    return () => {
      wireMat.dispose();
      skinMat.dispose();
      glowMat.dispose();
    };
  }, [wireMat, skinMat, glowMat]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const level = THREE.MathUtils.clamp(speechLevelRef.current, 0, 1);

    // Subtle natural breathing + posture per state
    if (groupRef.current) {
      const targetRotY = pointerRef.current.x * 0.28 + (avatarState === "thinking" ? Math.sin(t * 1.4) * 0.14 : Math.sin(t * 0.6) * 0.05);
      const targetRotX = pointerRef.current.y * 0.18 + (avatarState === "listening" ? -0.06 : avatarState === "thinking" ? 0.08 : Math.sin(t * 0.8) * 0.03);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, Math.min(1, delta * 5));
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, Math.min(1, delta * 5));
      groupRef.current.position.y = Math.sin(t * 1.6) * 0.04;
    }

    // Periodic human eye blinking
    let eyeScaleY = 1;
    if (t >= blinkStateRef.current.nextBlinkAt) {
      blinkStateRef.current.closingUntil = t + 0.16;
      blinkStateRef.current.nextBlinkAt = t + 2.6 + (Math.sin(t * 13.7) * 0.5 + 0.5) * 3.0;
    }
    if (t < blinkStateRef.current.closingUntil) {
      const progress = 1 - (blinkStateRef.current.closingUntil - t) / 0.16;
      eyeScaleY = Math.max(0.08, Math.abs(Math.cos(progress * Math.PI)));
    }
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = eyeScaleY;
      rightEyeRef.current.scale.y = eyeScaleY;
      const gazeX = THREE.MathUtils.clamp(pointerRef.current.x * 0.05, -0.06, 0.06);
      const gazeY = THREE.MathUtils.clamp(-pointerRef.current.y * 0.04, -0.04, 0.04);
      leftEyeRef.current.position.x = -0.34 + gazeX;
      rightEyeRef.current.position.x = 0.34 + gazeX;
      leftEyeRef.current.position.y = 0.18 + gazeY;
      rightEyeRef.current.position.y = 0.18 + gazeY;
    }

    // Eyebrow expressions
    if (leftBrowRef.current && rightBrowRef.current) {
      const browRaise = avatarState === "listening" ? 0.06 : avatarState === "speaking" ? level * 0.05 : avatarState === "thinking" ? 0.03 : 0;
      const browTilt = avatarState === "thinking" ? 0.12 : avatarState === "error" ? -0.18 : 0.04;
      leftBrowRef.current.position.y = THREE.MathUtils.lerp(leftBrowRef.current.position.y, 0.42 + browRaise, Math.min(1, delta * 8));
      rightBrowRef.current.position.y = THREE.MathUtils.lerp(rightBrowRef.current.position.y, 0.42 + browRaise, Math.min(1, delta * 8));
      leftBrowRef.current.rotation.z = browTilt;
      rightBrowRef.current.rotation.z = -browTilt;
    }

    // Real-time Audio/Speech Lip Sync
    const openAmount = avatarState === "speaking" ? Math.max(0.03, level * 0.24) : 0.01;
    if (jawRef.current) {
      jawRef.current.position.y = THREE.MathUtils.lerp(jawRef.current.position.y, -0.42 - openAmount * 0.65, Math.min(1, delta * 24));
    }
    if (upperLipRef.current && lowerLipRef.current) {
      upperLipRef.current.position.y = THREE.MathUtils.lerp(upperLipRef.current.position.y, -0.30 + openAmount * 0.22, Math.min(1, delta * 24));
      lowerLipRef.current.position.y = THREE.MathUtils.lerp(lowerLipRef.current.position.y, -0.35 - openAmount * 0.72, Math.min(1, delta * 24));
      const mouthWidth = 1 + openAmount * 0.45;
      upperLipRef.current.scale.x = mouthWidth;
      lowerLipRef.current.scale.x = mouthWidth * 0.92;
    }

    // Neural Halo rings
    const spinSpeed = avatarState === "thinking" ? 2.4 : avatarState === "speaking" ? 1.2 + level * 1.8 : avatarState === "listening" ? 0.9 : 0.35;
    if (haloOuterRef.current) haloOuterRef.current.rotation.z += delta * spinSpeed;
    if (haloInnerRef.current) haloInnerRef.current.rotation.z -= delta * spinSpeed * 1.3;
  });

  return (
    <group>
      {/* Orbital Holographic Neural Halos */}
      <mesh ref={haloOuterRef} position={[0, 0.1, -0.55]}>
        <torusGeometry args={[1.55, 0.014, 12, 80]} />
        <meshBasicMaterial color={avatarState === "error" ? "#ef4444" : palette.primary} transparent opacity={0.45} />
      </mesh>
      <mesh ref={haloInnerRef} position={[0, 0.1, -0.45]}>
        <torusGeometry args={[1.28, 0.01, 12, 64, Math.PI * 1.4]} />
        <meshBasicMaterial color={palette.secondary} transparent opacity={0.6} />
      </mesh>

      {/* Main Sculpted Head Rig */}
      <group ref={groupRef}>
        {/* Cranium & Face Mask */}
        <mesh material={skinMat} position={[0, 0.12, 0]} scale={[0.88, 1.12, 0.94]}>
          <sphereGeometry args={[0.92, 32, 32]} />
        </mesh>
        <mesh material={wireMat} position={[0, 0.12, 0]} scale={[0.90, 1.14, 0.96]}>
          <icosahedronGeometry args={[0.92, 2]} />
        </mesh>

        {/* Cheekbone Contour Rings */}
        <mesh position={[0, -0.02, 0.25]} rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[0.68, 0.01, 8, 48]} />
          <meshBasicMaterial color={palette.primary} transparent opacity={0.3} />
        </mesh>

        {/* Subtle Nose Bridge */}
        <mesh material={wireMat} position={[0, -0.02, 0.85]} scale={[0.14, 0.36, 0.18]}>
          <coneGeometry args={[0.6, 1.0, 4]} />
        </mesh>

        {/* Expressive Brows */}
        <mesh ref={leftBrowRef} position={[-0.34, 0.42, 0.80]}>
          <boxGeometry args={[0.28, 0.032, 0.04]} />
          <meshBasicMaterial color={palette.primary} />
        </mesh>
        <mesh ref={rightBrowRef} position={[0.34, 0.42, 0.80]}>
          <boxGeometry args={[0.28, 0.032, 0.04]} />
          <meshBasicMaterial color={palette.primary} />
        </mesh>

        {/* Animated Eyes with Iris Glow */}
        <group ref={leftEyeRef} position={[-0.34, 0.18, 0.78]}>
          <mesh>
            <sphereGeometry args={[0.11, 20, 20]} />
            <meshBasicMaterial color="#020617" />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <torusGeometry args={[0.068, 0.016, 12, 24]} />
            <meshBasicMaterial color={avatarState === "error" ? "#ef4444" : palette.primary} />
          </mesh>
          <mesh position={[0, 0, 0.095]}>
            <circleGeometry args={[0.032, 16]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>

        <group ref={rightEyeRef} position={[0.34, 0.18, 0.78]}>
          <mesh>
            <sphereGeometry args={[0.11, 20, 20]} />
            <meshBasicMaterial color="#020617" />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <torusGeometry args={[0.068, 0.016, 12, 24]} />
            <meshBasicMaterial color={avatarState === "error" ? "#ef4444" : palette.primary} />
          </mesh>
          <mesh position={[0, 0, 0.095]}>
            <circleGeometry args={[0.032, 16]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>

        {/* Speech-Synchronized Mouth Lips */}
        <mesh ref={upperLipRef} material={glowMat} position={[0, -0.30, 0.84]}>
          <capsuleGeometry args={[0.018, 0.24, 6, 12]} />
          <meshBasicMaterial color={palette.primary} />
        </mesh>
        <mesh ref={lowerLipRef} material={glowMat} position={[0, -0.35, 0.83]}>
          <capsuleGeometry args={[0.02, 0.22, 6, 12]} />
          <meshBasicMaterial color={palette.primary} />
        </mesh>

        {/* Articulated Lower Jaw */}
        <group ref={jawRef} position={[0, -0.42, 0.14]}>
          <mesh material={skinMat} scale={[0.68, 0.55, 0.72]}>
            <sphereGeometry args={[0.65, 24, 16]} />
          </mesh>
          <mesh material={wireMat} scale={[0.70, 0.57, 0.74]}>
            <icosahedronGeometry args={[0.65, 1]} />
          </mesh>
        </group>

        {/* Neck & Shoulder Pedestal */}
        <mesh material={skinMat} position={[0, -1.08, -0.05]}>
          <cylinderGeometry args={[0.32, 0.44, 0.75, 24]} />
        </mesh>
        <mesh material={wireMat} position={[0, -1.52, -0.05]} scale={[1.55, 0.35, 0.9]}>
          <cylinderGeometry args={[0.75, 1.05, 0.65, 24]} />
        </mesh>
      </group>
    </group>
  );
}

export interface Avatar3DProps {
  avatarState: AvatarState;
  speechLevelRef: React.MutableRefObject<number>;
  theme?: AvatarTheme;
  minimized?: boolean;
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onToggleMinimize?: () => void;
}

export function Avatar3D({
  avatarState,
  speechLevelRef,
  theme = "cyan",
  minimized = false,
  fullscreen = false,
}: Avatar3DProps) {
  const pointerRef = useRef({ x: 0, y: 0 });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const palette = THEME_COLORS[theme];

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        };
      }}
      onMouseLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
      className={`relative overflow-hidden rounded-lg border border-hud-cyan/30 bg-black/60 backdrop-blur-md transition-all duration-300 ${
        fullscreen
          ? "h-[68vh] w-full"
          : minimized
            ? "h-40 w-40 rounded-full"
            : "h-[360px] w-full"
      }`}
      style={{ boxShadow: `0 0 32px ${palette.primary}22` }}
    >
      {/* Status Pill */}
      {!minimized && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 rounded border border-hud-cyan/30 bg-black/70 px-2.5 py-1 font-display text-[10px] tracking-[0.25em] text-hud-cyan">
          <span
            className={`h-2 w-2 rounded-full ${
              avatarState === "speaking"
                ? "bg-hud-green animate-ping"
                : avatarState === "listening"
                  ? "bg-hud-cyan animate-pulse"
                  : avatarState === "thinking"
                    ? "bg-amber-400 animate-spin"
                    : avatarState === "error"
                      ? "bg-red-500"
                      : "bg-hud-cyan/50"
            }`}
          />
          AVATAR · {avatarState.toUpperCase()}
        </div>
      )}

      {mounted ? (
        <Canvas camera={{ position: [0, 0.05, 3.3], fov: 42 }}>
          <ambientLight intensity={0.65} />
          <pointLight position={[2.5, 2.5, 3]} intensity={1.8} color={palette.primary} />
          <pointLight position={[-2.5, -1, 2]} intensity={0.9} color={palette.secondary} />
          <HumanoidHoloRig
            avatarState={avatarState}
            speechLevelRef={speechLevelRef}
            theme={theme}
            pointerRef={pointerRef}
          />
        </Canvas>
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display text-xs tracking-[0.3em] text-hud-cyan/60">
          INITIALIZING 3D AVATAR...
        </div>
      )}
    </div>
  );
}
