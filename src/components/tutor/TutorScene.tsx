"use client";

import { RoundedBox } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group, Mesh } from "three";

export type TutorMood = "idle" | "correct" | "wrong";
export type TutorPhase = "rest" | "react" | "explain";

export interface TutorSceneProps {
  mood: TutorMood;
  phase: TutorPhase;
  /** Mouth moves while true (typing out or reading aloud). */
  talking: boolean;
  /** Blazer colour, from the track theme. */
  accent: string;
  /** prefers-reduced-motion: no motion, only expression changes. */
  reduced: boolean;
  /** Changes on every new verdict, restarting the reaction. */
  eventKey: number;
}

const SKIN = "#c08e6c";
const HAIR = "#211b18";
const INK = "#1b1f27";

/** Move `cur` toward `target`; snap when motion is reduced. */
const damp = (cur: number, target: number, k: number, dt: number, snap: boolean) =>
  snap ? target : cur + (target - cur) * Math.min(1, dt * k);

/**
 * An original proctor figure built from primitives: glasses, a blazer in the
 * track colour, a lanyard ID and a clipboard. Every pose is computed here from
 * the mood and phase; nothing is loaded from the network.
 */
function Proctor({ mood, phase, talking, accent, reduced, eventKey }: TutorSceneProps) {
  const torso = useRef<Group>(null);
  const head = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const browL = useRef<Mesh>(null);
  const browR = useRef<Mesh>(null);
  const mouth = useRef<Mesh>(null);
  const smile = useRef<Mesh>(null);
  const shoulder = useRef<Group>(null);
  const elbow = useRef<Group>(null);
  const started = useRef<number | null>(null);
  const invalidate = useThree((s) => s.invalidate);

  // Restart the reaction clock on each verdict; in reduced motion, draw one new frame.
  useEffect(() => {
    started.current = null;
    invalidate();
  }, [eventKey, mood, phase, talking, reduced, invalidate]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (started.current === null) started.current = t;
    const since = t - started.current;
    const snap = reduced;
    const dt = Math.min(delta, 0.05);
    const live = !reduced;

    // Breathing and idle sway
    if (torso.current) torso.current.scale.y = live ? 1 + 0.012 * Math.sin(t * 1.6) : 1;

    // Head: nod for correct, shake for wrong, small tilt while thinking/explaining
    let rx = 0;
    let ry = live ? 0.06 * Math.sin(t * 0.45) : 0;
    let rz = 0;
    if (mood === "correct" && phase === "react" && live) {
      rx = 0.2 * Math.sin(since * 9) * Math.max(0, 1 - since / 1.3);
    } else if (mood === "wrong" && phase === "react") {
      if (live) ry = 0.24 * Math.sin(since * 11) * Math.max(0, 1 - since / 1.1);
      rz = since > 1.1 || !live ? 0.1 : 0;
    } else if (mood === "wrong" && phase === "explain") {
      rz = 0.06;
      rx = -0.04;
    }
    if (head.current) {
      head.current.rotation.x = live && mood === "correct" && phase === "react" ? rx : damp(head.current.rotation.x, rx, 6, dt, snap);
      head.current.rotation.y = live && mood === "wrong" && phase === "react" && since < 1.1 ? ry : damp(head.current.rotation.y, ry, 4, dt, snap);
      head.current.rotation.z = damp(head.current.rotation.z, rz, 5, dt, snap);
    }

    // Blink every ~3.7 s
    if (eyes.current) eyes.current.scale.y = live && t % 3.7 < 0.11 ? 0.12 : 1;

    // Brows: lifted when pleased, inner corners up when concerned
    const browY = mood === "correct" ? 0.2 : 0.175;
    const browTilt = mood === "wrong" ? 0.22 : mood === "correct" ? -0.05 : 0;
    if (browL.current && browR.current) {
      browL.current.position.y = damp(browL.current.position.y, browY, 8, dt, snap);
      browR.current.position.y = damp(browR.current.position.y, browY, 8, dt, snap);
      browL.current.rotation.z = damp(browL.current.rotation.z, -browTilt, 8, dt, snap);
      browR.current.rotation.z = damp(browR.current.rotation.z, browTilt, 8, dt, snap);
    }

    // Mouth: jaw opens and closes while talking; a smile for correct answers
    if (mouth.current) {
      const open = talking ? (live ? 0.35 + 0.65 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3 + 1)) : 0.6) : 0.12;
      mouth.current.scale.y = damp(mouth.current.scale.y, open, 18, dt, snap);
      mouth.current.visible = !(mood === "correct" && !talking);
    }
    if (smile.current) smile.current.visible = mood === "correct" && !talking;

    // Right arm: rest, raised hand (correct), hand to chin (thinking), open-palm (explaining)
    let sx = 0;
    let sz = -0.12;
    let ex = 0;
    if (mood === "correct" && phase === "react") {
      sx = -0.5;
      sz = -0.95;
      ex = -1.7 + (live ? 0.18 * Math.sin(since * 10) * Math.max(0, 1 - since / 1.2) : 0);
    } else if (mood === "wrong" && phase === "react" && (since > 1.1 || !live)) {
      sx = -1.05;
      sz = 0.45;
      ex = -2.05;
    } else if (phase === "explain") {
      sx = -0.85;
      sz = -0.3;
      ex = -1.15 + (live && talking ? 0.22 * Math.sin(t * 3.1) : 0);
    }
    if (shoulder.current && elbow.current) {
      shoulder.current.rotation.x = damp(shoulder.current.rotation.x, sx, 6, dt, snap);
      shoulder.current.rotation.z = damp(shoulder.current.rotation.z, sz, 6, dt, snap);
      elbow.current.rotation.x = damp(elbow.current.rotation.x, ex, 7, dt, snap);
    }
  });

  return (
    <group position={[0, -0.1, 0]}>
      {/* Torso: blazer, shirt and lanyard ID */}
      <group ref={torso} position={[0, -0.95, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.52, 0.72, 1.15, 32]} />
          <meshStandardMaterial color={accent} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.34, 0.47]} rotation={[0.38, 0, 0]}>
          <coneGeometry args={[0.17, 0.42, 3]} />
          <meshStandardMaterial color="#f3f1ea" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.5, 0.42]} rotation={[0.5, 0, 0]}>
          <torusGeometry args={[0.24, 0.012, 6, 24, Math.PI]} />
          <meshStandardMaterial color="#b9913f" />
        </mesh>
        <RoundedBox args={[0.2, 0.26, 0.02]} radius={0.02} position={[0.08, 0.05, 0.62]} rotation={[0.25, 0, 0.05]}>
          <meshStandardMaterial color="#f7f3e6" roughness={0.6} />
        </RoundedBox>
        <mesh position={[0.08, 0.12, 0.635]} rotation={[0.25, 0, 0.05]}>
          <boxGeometry args={[0.16, 0.05, 0.005]} />
          <meshStandardMaterial color={accent} />
        </mesh>
      </group>

      {/* Neck */}
      <mesh position={[0, -0.27, 0]}>
        <cylinderGeometry args={[0.13, 0.15, 0.25, 20]} />
        <meshStandardMaterial color={SKIN} roughness={0.7} />
      </mesh>

      {/* Head */}
      <group ref={head} position={[0, 0.16, 0]}>
        <mesh>
          <sphereGeometry args={[0.4, 40, 32]} />
          <meshStandardMaterial color={SKIN} roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.06, -0.02]} rotation={[-0.25, 0, 0]}>
          <sphereGeometry args={[0.418, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color={HAIR} roughness={0.9} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.4 * s, -0.02, 0]}>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshStandardMaterial color={SKIN} roughness={0.7} />
          </mesh>
        ))}
        <group ref={eyes} position={[0, 0.03, 0]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0.14 * s, 0, 0.37]}>
              <sphereGeometry args={[0.04, 16, 12]} />
              <meshStandardMaterial color={INK} roughness={0.3} />
            </mesh>
          ))}
        </group>
        {/* Glasses */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.145 * s, 0.03, 0.4]}>
            <torusGeometry args={[0.095, 0.011, 8, 32]} />
            <meshStandardMaterial color={INK} metalness={0.3} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 0.04, 0.41]}>
          <boxGeometry args={[0.09, 0.012, 0.012]} />
          <meshStandardMaterial color={INK} />
        </mesh>
        <mesh ref={browL} position={[-0.145, 0.175, 0.38]}>
          <boxGeometry args={[0.13, 0.022, 0.02]} />
          <meshStandardMaterial color={HAIR} />
        </mesh>
        <mesh ref={browR} position={[0.145, 0.175, 0.38]}>
          <boxGeometry args={[0.13, 0.022, 0.02]} />
          <meshStandardMaterial color={HAIR} />
        </mesh>
        <mesh position={[0, -0.06, 0.4]}>
          <sphereGeometry args={[0.045, 16, 12]} />
          <meshStandardMaterial color="#b07e5d" roughness={0.7} />
        </mesh>
        <mesh ref={mouth} position={[0, -0.19, 0.365]} scale={[1, 0.12, 1]}>
          <sphereGeometry args={[0.075, 20, 12]} />
          <meshStandardMaterial color="#5e2f28" roughness={0.8} />
        </mesh>
        <mesh ref={smile} position={[0, -0.16, 0.372]} rotation={[0.2, 0, Math.PI]} visible={false}>
          <torusGeometry args={[0.07, 0.013, 8, 24, Math.PI]} />
          <meshStandardMaterial color="#5e2f28" />
        </mesh>
      </group>

      {/* Right arm (viewer's left): shoulder → elbow → hand */}
      <group ref={shoulder} position={[-0.6, -0.5, 0.05]}>
        <mesh position={[0, -0.27, 0]}>
          <cylinderGeometry args={[0.1, 0.09, 0.54, 16]} />
          <meshStandardMaterial color={accent} roughness={0.8} />
        </mesh>
        <group ref={elbow} position={[0, -0.54, 0]}>
          <mesh position={[0, -0.22, 0]}>
            <cylinderGeometry args={[0.085, 0.075, 0.44, 16]} />
            <meshStandardMaterial color={accent} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.5, 0]}>
            <sphereGeometry args={[0.085, 16, 12]} />
            <meshStandardMaterial color={SKIN} roughness={0.7} />
          </mesh>
        </group>
      </group>

      {/* Left arm holding a clipboard */}
      <group position={[0.62, -0.5, 0.05]} rotation={[-1.05, 0, -0.35]}>
        <mesh position={[0, -0.27, 0]}>
          <cylinderGeometry args={[0.1, 0.09, 0.54, 16]} />
          <meshStandardMaterial color={accent} roughness={0.8} />
        </mesh>
        <group position={[0, -0.5, 0.05]} rotation={[0, 0, 0.9]}>
          <RoundedBox args={[0.36, 0.46, 0.03]} radius={0.015} position={[0.05, -0.12, 0.08]} rotation={[1.3, 0, 0]}>
            <meshStandardMaterial color="#9a7a52" roughness={0.8} />
          </RoundedBox>
        </group>
      </group>
    </group>
  );
}

export default function TutorScene(props: TutorSceneProps) {
  return (
    <Canvas
      frameloop={props.reduced ? "demand" : "always"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.05, 3.3], fov: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[2.5, 3, 4]} intensity={1.6} />
      <directionalLight position={[-3, 1, 2]} intensity={0.45} color="#dfe6ff" />
      <Proctor {...props} />
    </Canvas>
  );
}
