import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { KeyMappings } from '../types';
import { sfx } from '../utils/audio';
import { Pause, Play, RotateCcw, Home, ShieldAlert, Zap, Sparkles, Trophy } from 'lucide-react';
import { EndingRPGScreen } from './EndingRPGScreen';

interface Game3DProps {
  keys: KeyMappings;
  onExitToMenu: () => void;
}

// 2D Billboard Facing Camera Character Component
interface CharacterProps {
  playerPos: THREE.Vector3;
  animRow: number; // 0: Idle, 1: Walk, 2: Attack, 3: Dance
  facingLeft: boolean;
  isSpecialActive: boolean;
}

const BillboardCharacter: React.FC<CharacterProps> = ({ playerPos, animRow, facingLeft, isSpecialActive }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const textureRef = useRef<THREE.Texture | null>(null);
  const frameRef = useRef(0);
  const timerRef = useRef(0);

  // Load Sprite Sheet Texture (256x256, 4x4 frames)
  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/player_mask_fmn9yv.png');
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(0.25, 0.25); // Show 1 frame (1/4 width, 1/4 height)
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }, []);

  useEffect(() => {
    textureRef.current = texture;
  }, [texture]);

  useFrame((state, delta) => {
    if (!meshRef.current || !textureRef.current) return;

    // Billboard effect: make mesh always face camera
    meshRef.current.quaternion.copy(state.camera.quaternion);

    // Sprite Animation Loop (4 frames per row)
    timerRef.current += delta;
    const fps = animRow === 1 ? 10 : animRow === 2 ? 14 : animRow === 3 ? 8 : 4; // Faster animation for attack/dance
    if (timerRef.current >= 1 / fps) {
      timerRef.current = 0;
      frameRef.current = (frameRef.current + 1) % 4;
    }

    // Update UV offset based on current frame and animRow
    // UV origin (0,0) is bottom-left in ThreeJS. Row 0 is top (0.75), Row 3 is bottom (0).
    const u = frameRef.current * 0.25;
    const v = (3 - animRow) * 0.25;
    textureRef.current.offset.set(u, v);

    // Sync position
    meshRef.current.position.copy(playerPos);
    meshRef.current.position.y = playerPos.y + 1.8; // Stand on ground

    // Mirror horizontally if facing left
    meshRef.current.scale.set(facingLeft ? -3.5 : 3.5, 3.5, 1);
  });

  return (
    <group>
      <mesh ref={meshRef}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={texture}
          transparent={true}
          side={THREE.DoubleSide}
          roughness={0.8}
          emissive={isSpecialActive ? new THREE.Color('#ffd166') : new THREE.Color('#000000')}
          emissiveIntensity={isSpecialActive ? 0.6 : 0}
        />
      </mesh>
      {/* Shadow under player */}
      <mesh position={[playerPos.x, 0.02, playerPos.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.7, 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.5} />
      </mesh>
    </group>
  );
};

// Ground Plane 50x50 with Tiled Texture
const GroundPlane: React.FC = () => {
  const groundTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/ground_d1kjrx.png');
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(30, 30); // Small tiling across 50x50 plane
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    return tex;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial map={groundTex} roughness={0.9} metalness={0.1} />
      </mesh>
      {/* Boundary Fence / Decorative Edge */}
      <gridHelper args={[50, 50, '#e11d48', '#222222']} position={[0, 0.01, 0]} />
    </group>
  );
};

// 3D Enemy Billboard Component
interface Enemy3D {
  id: string;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  type: 'ghost' | 'shaman' | 'demon';
  color: string;
  speed: number;
  facingLeft: boolean;
  hitCount: number;
  knockbackVel: THREE.Vector3;
  knockbackTimer: number;
  flashRedTimer: number;
  animRow: number; // 0: Idle/standing, 1: Walking
  frame: number;
  animTimer: number;
  isDying: boolean;
  dyingTimer: number;
}

const BillboardEnemy: React.FC<{ enemy: Enemy3D }> = ({ enemy }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const textureRef = useRef<THREE.Texture | null>(null);

  // Load Enemy Sprite Sheet (256x256, 4 columns, 2 rows)
  // Row 0 (top): Stand, Row 1 (bottom): Walk
  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439979/enemy_mp1zhh.png');
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(0.25, 0.5); // 4 columns (0.25 each), 2 rows (0.5 each)
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }, []);

  useEffect(() => {
    textureRef.current = texture;
  }, [texture]);

  useFrame((state, delta) => {
    if (!meshRef.current || !textureRef.current) return;

    // Billboard effect: Face camera
    meshRef.current.quaternion.copy(state.camera.quaternion);

    // Update texture UV coordinates based on frame and animRow
    const u = enemy.frame * 0.25;
    const v = (1 - enemy.animRow) * 0.5; // Row 0 is Idle (v = 0.5), Row 1 is Walk (v = 0.0)
    textureRef.current.offset.set(u, v);

    // Sync position
    meshRef.current.position.copy(enemy.pos);
    meshRef.current.position.y = enemy.type === 'demon' ? 2.0 : 1.4;

    // If dying, apply spinning animation and floating upwards
    if (enemy.isDying) {
      meshRef.current.rotation.z += delta * 12.0;
      meshRef.current.position.y += (0.6 - enemy.dyingTimer) * 12.0;
    }

    // Mirror scale horizontally based on facing direction
    // Since default is facing Left, positive scale.x means facing left, negative scale.x means facing right
    const baseSize = enemy.type === 'demon' ? 3.2 : 2.2;
    meshRef.current.scale.set(enemy.facingLeft ? baseSize : -baseSize, baseSize, 1.0);
  });

  // Calculate emissive flashing effect
  let emissiveColor = '#000000';
  let emissiveIntensity = 0;

  if (enemy.isDying) {
    // Flash white rapidly when dying
    const flash = Math.sin(Date.now() * 0.04) > 0;
    emissiveColor = flash ? '#ffffff' : '#333333';
    emissiveIntensity = 2.5;
  } else if (enemy.flashRedTimer > 0) {
    // Flash red when hit or attacking
    emissiveColor = '#ff2222';
    emissiveIntensity = 2.0;
  }

  return (
    <group>
      <mesh ref={meshRef}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={texture}
          transparent={true}
          side={THREE.DoubleSide}
          roughness={0.7}
          emissive={new THREE.Color(emissiveColor)}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {/* Enemy Shadow */}
      <mesh position={[enemy.pos.x, 0.02, enemy.pos.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[(enemy.type === 'demon' ? 1.0 : 0.6) * (enemy.isDying ? Math.max(0, enemy.dyingTimer / 0.6) : 1), 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.4} />
      </mesh>
    </group>
  );
};

// 3D Grass Item Component (Interactive Squash Effect)
const GrassItem: React.FC<{ pos: THREE.Vector3; playerPos: THREE.Vector3 }> = ({ pos, playerPos }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const targetScaleY = useRef(1.5);
  const currentScaleY = useRef(1.5);

  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/grass_2_kjkske.png');
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Face camera
    meshRef.current.quaternion.copy(state.camera.quaternion);

    // Calculate planar distance to player
    const dx = playerPos.x - pos.x;
    const dz = playerPos.z - pos.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < 1.3) {
      // Stepped on: Squash down flat!
      targetScaleY.current = 0.15;
    } else {
      // Unstepped: Restore height
      targetScaleY.current = 1.5;
    }

    // Smooth transition
    currentScaleY.current += (targetScaleY.current - currentScaleY.current) * 14 * delta;

    // Set position and scale (y offset is half of current height)
    meshRef.current.position.set(pos.x, currentScaleY.current * 0.5, pos.z);
    meshRef.current.scale.set(1.5, currentScaleY.current, 1.0);
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial map={texture} transparent={true} side={THREE.DoubleSide} roughness={0.9} />
    </mesh>
  );
};

// 3D Red Mask Collectible Item Component
interface Item3D {
  id: string;
  pos: THREE.Vector3;
}

const BillboardItem: React.FC<{ pos: THREE.Vector3 }> = ({ pos }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/item_a371ol.png');
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }, []);

  useFrame((state) => {
    if (!meshRef.current) return;
    meshRef.current.quaternion.copy(state.camera.quaternion);
    meshRef.current.position.copy(pos);
    meshRef.current.position.y = 1.0 + Math.sin(state.clock.getElapsedTime() * 3.5) * 0.18;
  });

  return (
    <group>
      <mesh ref={meshRef}>
        <planeGeometry args={[1.5, 1.5]} />
        <meshStandardMaterial map={texture} transparent={true} side={THREE.DoubleSide} roughness={0.5} />
      </mesh>
      <mesh position={[pos.x, 0.02, pos.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.45, 16]} />
        <meshBasicMaterial color="#e11d48" transparent opacity={0.4} />
      </mesh>
    </group>
  );
};

// Boss and Hazard interfaces and components
export interface Boss3D {
  id: string;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  state: 'idle' | 'dashing' | 'charging' | 'dying';
  stateTimer: number;
  targetPos: THREE.Vector3;
  flashRedTimer: number;
  animRow: number;
  frame: number;
  animTimer: number;
  facingLeft: boolean;
}

export interface Fireball3D {
  id: string;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  pos: THREE.Vector3;
  progress: number;
  duration: number;
}

const BillboardBoss: React.FC<{ boss: Boss3D }> = ({ boss }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const textureRef = useRef<THREE.Texture | null>(null);

  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/boss_pblkge.png');
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(0.5, 0.5); // 2 columns (0.5 each), 2 rows (0.5 each)
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }, []);

  useEffect(() => {
    textureRef.current = texture;
  }, [texture]);

  useFrame((state, delta) => {
    if (!meshRef.current || !textureRef.current) return;

    meshRef.current.quaternion.copy(state.camera.quaternion);

    const u = boss.frame * 0.5;
    const v = (1 - boss.animRow) * 0.5;
    textureRef.current.offset.set(u, v);

    meshRef.current.position.copy(boss.pos);

    let scaleX = boss.facingLeft ? 6.5 : -6.5;
    let scaleY = 6.5;

    if (boss.state === 'charging') {
      const pulse = 1.0 + Math.sin(state.clock.getElapsedTime() * 15.0) * 0.15;
      scaleX *= pulse;
      scaleY *= (2.0 - pulse);
    } else if (boss.state === 'dying') {
      meshRef.current.rotation.z += delta * 8.0;
    }

    meshRef.current.scale.set(scaleX, scaleY, 1.0);
  });

  let emissiveColor = '#000000';
  let emissiveIntensity = 0;

  if (boss.state === 'dying') {
    const flash = Math.sin(Date.now() * 0.05) > 0;
    emissiveColor = flash ? '#ffffff' : '#440000';
    emissiveIntensity = 3.0;
  } else if (boss.flashRedTimer > 0) {
    emissiveColor = '#ff2222';
    emissiveIntensity = 2.0;
  } else if (boss.state === 'charging') {
    emissiveColor = '#ea580c';
    emissiveIntensity = 1.2 + Math.sin(Date.now() * 0.01) * 0.6;
  }

  return (
    <group>
      <mesh ref={meshRef}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={texture}
          transparent={true}
          side={THREE.DoubleSide}
          roughness={0.6}
          emissive={new THREE.Color(emissiveColor)}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      <mesh position={[boss.pos.x, 0.03, boss.pos.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.0 * (boss.state === 'dying' ? Math.max(0, boss.stateTimer / 1.5) : 1), 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.6} />
      </mesh>
    </group>
  );
};

const FallingFireball: React.FC<{ fireball: Fireball3D }> = ({ fireball }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.x += delta * 5;
    meshRef.current.rotation.y += delta * 5;
  });

  return (
    <group>
      <mesh position={[fireball.targetPos.x, 0.04, fireball.targetPos.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.5, 32]} />
        <meshBasicMaterial
          color="#ff3700"
          transparent
          opacity={0.15 + fireball.progress * 0.55}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[fireball.targetPos.x, 0.045, fireball.targetPos.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.5, 32]} />
        <meshBasicMaterial
          color="#ffd166"
          transparent
          opacity={0.3 + fireball.progress * 0.7}
        />
      </mesh>
      <mesh ref={meshRef} position={fireball.pos}>
        <sphereGeometry args={[0.75, 16, 16]} />
        <meshStandardMaterial
          color="#ff4500"
          emissive="#ff0000"
          emissiveIntensity={2.0}
          roughness={0.2}
        />
      </mesh>
      <pointLight position={fireball.pos} distance={8} intensity={2.0} color="#ff4500" />
    </group>
  );
};

const WarpPortal: React.FC<{ pos: THREE.Vector3 }> = ({ pos }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime();
    if (ringRef.current) {
      ringRef.current.rotation.z = elapsed * 1.5;
    }
    if (coreRef.current) {
      const s = 1.0 + Math.sin(elapsed * 4.0) * 0.1;
      coreRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group position={[pos.x, 0.05, pos.z]}>
      <mesh ref={coreRef} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.8, 32]} />
        <meshBasicMaterial color="#7c3aed" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ringRef} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.6, 2.0, 32]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.8, 0]}>
        <cylinderGeometry args={[1.5, 1.8, 3.6, 16, 1, true]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[0, 2, 0]} intensity={2.5} color="#c084fc" distance={10} />
    </group>
  );
};

// Floating Particle System
const MagicalParticles: React.FC<{ isSpecialActive: boolean; playerPos: THREE.Vector3 }> = ({ isSpecialActive, playerPos }) => {
  const count = 60;
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 45;
      pos[i * 3 + 1] = Math.random() * 8 + 0.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 45;
    }
    return pos;
  }, [count]);

  const pointsRef = useRef<THREE.Points>(null);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += delta * 0.1;
    if (isSpecialActive) {
      pointsRef.current.position.lerp(new THREE.Vector3(playerPos.x, 0, playerPos.z), 0.05);
    } else {
      pointsRef.current.position.lerp(new THREE.Vector3(0, 0, 0), 0.02);
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.3} color={isSpecialActive ? '#ffd166' : '#e11d48'} transparent opacity={0.7} />
    </points>
  );
};

// Main Game Controller Hook inside Canvas
const GameScene: React.FC<{
  keys: KeyMappings;
  isPaused: boolean;
  gameOver: boolean;
  onUpdateStats: (score: number, hp: number, special: number, wave: number) => void;
  onGameOver: () => void;
  onGameCleared: () => void;
}> = ({ keys, isPaused, gameOver, onUpdateStats, onGameOver, onGameCleared }) => {
  const [playerPos] = useState(() => new THREE.Vector3(0, 0, 0));
  const [animRow, setAnimRow] = useState(0); // 0: Idle, 1: Walk, 2: Attack, 3: Dance
  const [facingLeft, setFacingLeft] = useState(false);
  const [isSpecialActive, setIsSpecialActive] = useState(false);
  const [enemies, setEnemies] = useState<Enemy3D[]>([]);
  const [items, setItems] = useState<Item3D[]>([]);
  const [bosses, setBosses] = useState<Boss3D[]>([]);
  const [fireballs, setFireballs] = useState<Fireball3D[]>([]);
  const [portal, setPortal] = useState<THREE.Vector3 | null>(null);

  // Generate 45 random grass positions on map start
  const grassPositions = useMemo(() => {
    const list: THREE.Vector3[] = [];
    for (let i = 0; i < 45; i++) {
      const gx = (Math.random() - 0.5) * 44; // Range -22 to 22
      const gz = (Math.random() - 0.5) * 44; // Range -22 to 22
      list.push(new THREE.Vector3(gx, 0, gz));
    }
    return list;
  }, []);

  // Refs for smooth movement and state management inside animation frame
  const stateRef = useRef({
    pos: new THREE.Vector3(0, 0, 0),
    vel: new THREE.Vector3(0, 0, 0),
    hp: 5, // 5 lives/hits system
    specialEnergy: 100,
    score: 0,
    wave: 1,
    pressed: new Set<string>(),
    attackTimer: 0,
    danceTimer: 0,
    specialBuffTimer: 0,
    invulnerableTimer: 0,
    lastSpawn: 0,
    spawnDelay: 2.2,
    enemies: [] as Enemy3D[],
    items: [] as Item3D[],
    lastItemSpawn: 0,
    defeatedCount: 0,
    bosses: [] as Boss3D[],
    bossDefeated: false,
    fireballs: [] as Fireball3D[],
    portal: null as THREE.Vector3 | null,
  });

  // Sync keyboard inputs
  useEffect(() => {
    const handleDown = (e: KeyboardEvent) => {
      let k = e.key.toUpperCase();
      if (e.key === ' ') k = 'SPACE';
      if (e.key === 'ArrowUp') k = 'UP';
      if (e.key === 'ArrowDown') k = 'DOWN';
      if (e.key === 'ArrowLeft') k = 'LEFT';
      if (e.key === 'ArrowRight') k = 'RIGHT';
      
      // Support physical layout codes (e.g. for Thai layout users)
      if (e.code === 'KeyW') k = 'W';
      else if (e.code === 'KeyA') k = 'A';
      else if (e.code === 'KeyS') k = 'S';
      else if (e.code === 'KeyD') k = 'D';
      else if (e.code === 'KeyP') k = 'P';
      else if (e.code === 'KeyO') k = 'O';
      else if (e.code === 'Space') k = 'SPACE';
      else if (e.code === 'ArrowUp') k = 'UP';
      else if (e.code === 'ArrowDown') k = 'DOWN';
      else if (e.code === 'ArrowLeft') k = 'LEFT';
      else if (e.code === 'ArrowRight') k = 'RIGHT';

      stateRef.current.pressed.add(k);

      if (isPaused || gameOver) return;

      // Trigger Attack (P or mapped attack key)
      if (k === keys.attack || k === 'P' || e.code === 'KeyP') {
        if (stateRef.current.attackTimer <= 0 && stateRef.current.danceTimer <= 0) {
          stateRef.current.attackTimer = 0.35; // 350ms punch animation
          setAnimRow(2);
          sfx.playAttack();

          const pPos = stateRef.current.pos;

          // Damage Boss if present
          stateRef.current.bosses.forEach((b) => {
            if (b.state !== 'dying') {
              const dist = b.pos.distanceTo(pPos);
              if (dist < 4.5) {
                b.hp -= 25; // 350 HP boss takes 14 hits to defeat
                b.flashRedTimer = 0.4;
                sfx.playHit();
                
                if (b.hp <= 0) {
                  b.hp = 0;
                  b.state = 'dying';
                  b.stateTimer = 1.5;
                  b.targetPos = new THREE.Vector3(b.pos.x, b.pos.y + 15, b.pos.z);
                }
              }
            }
          });

          // Damage nearby enemies in front
          stateRef.current.enemies.forEach((en) => {
            if (en.isDying) return; // Ignore already dying enemies

            const dist = en.pos.distanceTo(pPos);
            if (dist < 3.8) {
              en.hitCount = (en.hitCount || 0) + 1;
              en.flashRedTimer = 0.4; // Flash red color

              if (en.hitCount === 1) {
                // 1st Hit: Knockback in the direction they walked or away from player
                const kbDir = new THREE.Vector3().subVectors(en.pos, pPos).normalize();
                kbDir.y = 0;
                en.knockbackVel = kbDir.multiplyScalar(13); // Backward push
                en.knockbackTimer = 0.35; // duration of knockback push
                en.hp -= en.maxHp * 0.5; // lose 50% HP
                sfx.playHit();
              } else {
                // 2nd Hit: Knocked out/flying out of the screen, flashing white rapidly and vanishing!
                en.hp = 0; // Triggers death fly-away logic in the update loop
                sfx.playHit();
              }

              stateRef.current.specialEnergy = Math.min(100, stateRef.current.specialEnergy + 15);
            }
          });
        }
      }

      // Trigger Dance / Special Skill (O or mapped special key)
      if (k === keys.special || k === 'O' || e.code === 'KeyO') {
        if (stateRef.current.danceTimer <= 0 && stateRef.current.specialEnergy >= 40) {
          stateRef.current.specialEnergy -= 40;
          stateRef.current.danceTimer = 1.2; // 1.2s dancing
          stateRef.current.specialBuffTimer = 6.0; // 6s skill active
          setAnimRow(3);
          setIsSpecialActive(true);
          sfx.playSpecial();

          const pPos = stateRef.current.pos;

          // Damage Bosses if present with special dance wave
          stateRef.current.bosses.forEach((b) => {
            if (b.state !== 'dying') {
              const dist = b.pos.distanceTo(pPos);
              if (dist < 12) {
                b.hp -= 80; // Mass damage to Bosses! (80 HP)
                b.flashRedTimer = 0.4;
                sfx.playHit();
                if (b.hp <= 0) {
                  b.hp = 0;
                  b.state = 'dying';
                  b.stateTimer = 1.5;
                  b.targetPos = new THREE.Vector3(b.pos.x, b.pos.y + 15, b.pos.z);
                }
              }
            }
          });

          // AoE Dance Shockwave damage - instant flying defeat to all within radius!
          stateRef.current.enemies.forEach((en) => {
            if (en.isDying) return;
            if (en.pos.distanceTo(pPos) < 12) {
              en.hp = 0; // Trigger fly-out defeat!
            }
          });
        }
      }

      // Jump
      if (k === keys.jump || k === 'SPACE' || e.code === 'Space') {
        if (stateRef.current.pos.y <= 0.05) {
          stateRef.current.vel.y = 8;
          sfx.playJump();
        }
      }
    };

    const handleUp = (e: KeyboardEvent) => {
      let k = e.key.toUpperCase();
      if (e.key === ' ') k = 'SPACE';
      if (e.key === 'ArrowUp') k = 'UP';
      if (e.key === 'ArrowDown') k = 'DOWN';
      if (e.key === 'ArrowLeft') k = 'LEFT';
      if (e.key === 'ArrowRight') k = 'RIGHT';
      
      stateRef.current.pressed.delete(k);
      
      // Also delete physical layout codes to avoid keys getting stuck on different language settings
      if (e.code === 'KeyW') stateRef.current.pressed.delete('W');
      if (e.code === 'KeyA') stateRef.current.pressed.delete('A');
      if (e.code === 'KeyS') stateRef.current.pressed.delete('S');
      if (e.code === 'KeyD') stateRef.current.pressed.delete('D');
      if (e.code === 'KeyP') stateRef.current.pressed.delete('P');
      if (e.code === 'KeyO') stateRef.current.pressed.delete('O');
      if (e.code === 'Space') stateRef.current.pressed.delete('SPACE');
      if (e.code === 'ArrowUp') stateRef.current.pressed.delete('UP');
      if (e.code === 'ArrowDown') stateRef.current.pressed.delete('DOWN');
      if (e.code === 'ArrowLeft') stateRef.current.pressed.delete('LEFT');
      if (e.code === 'ArrowRight') stateRef.current.pressed.delete('RIGHT');
    };

    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    return () => {
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
    };
  }, [keys, isPaused, gameOver]);

  // Main 3D Loop
  useFrame((state, delta) => {
    if (isPaused || gameOver) return;

    const s = stateRef.current;
    const pk = s.pressed;

    // Timers
    if (s.attackTimer > 0) {
      s.attackTimer -= delta;
      if (s.attackTimer <= 0 && s.danceTimer <= 0) setAnimRow(0);
    }
    if (s.danceTimer > 0) {
      s.danceTimer -= delta;
      if (s.danceTimer <= 0 && s.attackTimer <= 0) setAnimRow(0);
    }
    if (s.specialBuffTimer > 0) {
      s.specialBuffTimer -= delta;
      if (s.specialBuffTimer <= 0) setIsSpecialActive(false);
    }
    if (s.invulnerableTimer > 0) s.invulnerableTimer -= delta;

    // 1. 8-Directional Movement (WASD + Arrow Keys)
    const speed = s.specialBuffTimer > 0 ? 8.5 : 6.0; // Speed buff while skill active
    let dx = 0;
    let dz = 0;

    if (s.danceTimer <= 0) { // Cannot walk while dancing
      if (pk.has(keys.moveLeft) || pk.has('A') || pk.has('LEFT')) dx -= 1;
      if (pk.has(keys.moveRight) || pk.has('D') || pk.has('RIGHT')) dx += 1;
      if (pk.has(keys.moveUp) || pk.has('W') || pk.has('UP')) dz -= 1;
      if (pk.has(keys.moveDown) || pk.has('S') || pk.has('DOWN')) dz += 1;
    }

    if (dx !== 0 || dz !== 0) {
      // Normalize diagonal speed
      const length = Math.hypot(dx, dz);
      s.pos.x += (dx / length) * speed * delta;
      s.pos.z += (dz / length) * speed * delta;

      // Constrain within Ground Plane 50x50 (-24 to +24)
      s.pos.x = THREE.MathUtils.clamp(s.pos.x, -24, 24);
      s.pos.z = THREE.MathUtils.clamp(s.pos.z, -24, 24);

      if (dx < 0) setFacingLeft(true);
      if (dx > 0) setFacingLeft(false);

      if (s.attackTimer <= 0 && s.danceTimer <= 0 && animRow !== 1) {
        setAnimRow(1); // Walk animation
      }
    } else {
      if (s.attackTimer <= 0 && s.danceTimer <= 0 && animRow !== 0) {
        setAnimRow(0); // Idle animation
      }
    }

    // Gravity simulation for Jump
    s.pos.y += s.vel.y * delta;
    if (s.pos.y > 0) {
      s.vel.y -= 22 * delta; // Gravity
    } else {
      s.pos.y = 0;
      s.vel.y = 0;
    }

    playerPos.copy(s.pos);

    // 2. Camera Following Character Smoothly
    // Position camera at a nice isometric/third-person angle
    const targetCamPos = new THREE.Vector3(s.pos.x + 0, s.pos.y + 8, s.pos.z + 11);
    state.camera.position.lerp(targetCamPos, 0.12);
    state.camera.lookAt(s.pos.x, s.pos.y + 1.2, s.pos.z);

    // 3. Enemy Spawning (Only if Bosses are not alive and Bosses have not been defeated yet)
    if (s.bosses.length === 0 && !s.bossDefeated) {
      s.lastSpawn += delta;
      if (s.lastSpawn >= s.spawnDelay) {
        s.lastSpawn = 0;
        s.spawnDelay = 1.0 + Math.random() * 2.0; // Randomize next spawn time between 1-3 seconds randomly
        
        const angle = Math.random() * Math.PI * 2;
        const spawnDist = 18;
        const ex = THREE.MathUtils.clamp(s.pos.x + Math.cos(angle) * spawnDist, -23, 23);
        const ez = THREE.MathUtils.clamp(s.pos.z + Math.sin(angle) * spawnDist, -23, 23);
        const types: ('ghost' | 'shaman' | 'demon')[] = ['ghost', 'ghost', 'shaman', 'demon'];
        const chosen = types[Math.floor(Math.random() * types.length)];

        s.enemies.push({
          id: Math.random().toString(),
          pos: new THREE.Vector3(ex, 0, ez),
          hp: chosen === 'demon' ? 140 : chosen === 'shaman' ? 80 : 50,
          maxHp: chosen === 'demon' ? 140 : chosen === 'shaman' ? 80 : 50,
          type: chosen,
          color: chosen === 'demon' ? '#dc2626' : chosen === 'shaman' ? '#9333ea' : '#06b6d4',
          speed: (Math.random() * 1.2 + 2.0) * (chosen === 'ghost' ? 1.3 : 1),
          facingLeft: true,
          hitCount: 0,
          knockbackVel: new THREE.Vector3(),
          knockbackTimer: 0,
          flashRedTimer: 0,
          animRow: 1, // Walk
          frame: Math.floor(Math.random() * 4),
          animTimer: 0,
          isDying: false,
          dyingTimer: 0,
        });

        if (s.enemies.length % 6 === 0) {
          s.wave += 1;
        }
      }
    }

    // Trigger Boss Spawning when 10+ enemies are defeated! (Spawns a Trio of 3 Bosses with 350 HP!)
    if (s.defeatedCount >= 10 && s.bosses.length === 0 && !s.bossDefeated) {
      s.bosses = [
        {
          id: 'boss_left',
          pos: new THREE.Vector3(-8, 3.5, -12),
          hp: 350,
          maxHp: 350,
          state: 'idle',
          stateTimer: 2.0,
          targetPos: new THREE.Vector3(-8, 3.5, -12),
          flashRedTimer: 0,
          animRow: 0,
          frame: 0,
          animTimer: 0,
          facingLeft: true,
        },
        {
          id: 'boss_center',
          pos: new THREE.Vector3(0, 3.5, -14),
          hp: 350,
          maxHp: 350,
          state: 'idle',
          stateTimer: 2.5,
          targetPos: new THREE.Vector3(0, 3.5, -14),
          flashRedTimer: 0,
          animRow: 0,
          frame: 0,
          animTimer: 0,
          facingLeft: true,
        },
        {
          id: 'boss_right',
          pos: new THREE.Vector3(8, 3.5, -12),
          hp: 350,
          maxHp: 350,
          state: 'idle',
          stateTimer: 3.0,
          targetPos: new THREE.Vector3(8, 3.5, -12),
          flashRedTimer: 0,
          animRow: 0,
          frame: 0,
          animTimer: 0,
          facingLeft: true,
        }
      ];
      sfx.playSpecial(); // Play entrance sound
    }

    // 3.5 Bosses State Machine Update
    for (let i = s.bosses.length - 1; i >= 0; i--) {
      const b = s.bosses[i];
      if (b.flashRedTimer > 0) b.flashRedTimer -= delta;
      b.stateTimer -= delta;

      // Anim loop
      b.animTimer += delta;
      if (b.animTimer >= 0.25) {
        b.animTimer = 0;
        b.frame = (b.frame + 1) % 2; // 2 frames
      }

      if (b.state === 'dying') {
        b.pos.y += 6.5 * delta;
        if (b.stateTimer <= 0) {
          const removedBoss = s.bosses.splice(i, 1)[0];
          // If this was the last boss, spawn portal and mark defeated
          if (s.bosses.length === 0) {
            s.bossDefeated = true;
            s.portal = new THREE.Vector3(removedBoss.pos.x, 0, removedBoss.pos.z);
            sfx.playSpecial();
          }
        }
      } else {
        // Normal state behavior
        if (b.state === 'idle') {
          const dir = new THREE.Vector3().subVectors(b.targetPos, b.pos);
          const dist = dir.length();
          if (dist > 0.1) {
            dir.normalize();
            b.pos.addScaledVector(dir, 4.5 * delta);
            b.facingLeft = dir.x < 0;
          }

          if (b.stateTimer <= 0) {
            if (Math.random() < 0.5) {
              b.state = 'dashing';
              b.animRow = 0;
              b.stateTimer = 1.1;
              const angle = Math.random() * Math.PI * 2;
              const radius = 5.0 + Math.random() * 5.0;
              b.targetPos.set(s.pos.x + Math.cos(angle) * radius, 1.8, s.pos.z + Math.sin(angle) * radius);
              b.targetPos.x = THREE.MathUtils.clamp(b.targetPos.x, -22, 22);
              b.targetPos.z = THREE.MathUtils.clamp(b.targetPos.z, -22, 22);
            } else {
              b.state = 'charging';
              b.animRow = 1; // charging pose
              b.stateTimer = 1.6;
              b.targetPos.copy(b.pos);
            }
          }
        } else if (b.state === 'dashing') {
          const dir = new THREE.Vector3().subVectors(b.targetPos, b.pos);
          const dist = dir.length();
          if (dist > 0.1) {
            dir.normalize();
            b.pos.addScaledVector(dir, 14.5 * delta);
            b.facingLeft = dir.x < 0;
          }

          if (s.invulnerableTimer <= 0 && b.pos.distanceTo(s.pos) < 2.5) {
            s.hp -= 1;
            s.invulnerableTimer = 1.0;
            sfx.playHit();
            if (s.hp <= 0) {
              s.hp = 0;
              onGameOver();
            }
          }

          if (b.stateTimer <= 0) {
            b.state = 'idle';
            b.animRow = 0;
            b.stateTimer = 1.5;
            b.targetPos.set((Math.random() - 0.5) * 35, 3.5, (Math.random() - 0.5) * 35);
          }
        } else if (b.state === 'charging') {
          if (b.stateTimer <= 0) {
            const pPos = s.pos;
            for (let j = 0; j < 3; j++) {
              const angle = Math.random() * Math.PI * 2;
              const range = Math.random() * 6.5;
              const targetX = THREE.MathUtils.clamp(pPos.x + Math.cos(angle) * range, -22, 22);
              const targetZ = THREE.MathUtils.clamp(pPos.z + Math.sin(angle) * range, -22, 22);
              
              s.fireballs.push({
                id: Math.random().toString(),
                startPos: new THREE.Vector3(b.pos.x, b.pos.y + 1.2, b.pos.z),
                targetPos: new THREE.Vector3(targetX, 0, targetZ),
                pos: new THREE.Vector3(b.pos.x, b.pos.y + 1.2, b.pos.z),
                progress: 0,
                duration: 1.5 + Math.random() * 0.8,
              });
            }
            sfx.playAttack();

            b.state = 'idle';
            b.animRow = 0;
            b.stateTimer = 2.0;
            b.targetPos.set((Math.random() - 0.5) * 35, 3.5, (Math.random() - 0.5) * 35);
          }
        }
      }
    }

    // 3.7 Update Fireballs
    for (let j = s.fireballs.length - 1; j >= 0; j--) {
      const fb = s.fireballs[j];
      fb.progress += delta / fb.duration;
      if (fb.progress >= 1.0) {
        const dist = s.pos.distanceTo(fb.targetPos);
        if (dist < 1.8 && s.invulnerableTimer <= 0) {
          s.hp -= 1;
          s.invulnerableTimer = 1.0;
          sfx.playHit();
          if (s.hp <= 0) {
            s.hp = 0;
            onGameOver();
          }
        }
        s.fireballs.splice(j, 1);
      } else {
        const start = fb.startPos;
        const target = fb.targetPos;
        fb.pos.x = THREE.MathUtils.lerp(start.x, target.x, fb.progress);
        fb.pos.z = THREE.MathUtils.lerp(start.z, target.z, fb.progress);
        const arcHeight = Math.sin(fb.progress * Math.PI) * 7.0;
        fb.pos.y = THREE.MathUtils.lerp(start.y, target.y, fb.progress) + arcHeight;
      }
    }

    // 3.8 Warp Portal collision check
    if (s.portal) {
      const dist = s.pos.distanceTo(s.portal);
      if (dist < 1.6) {
        onGameCleared();
      }
    }

    // 4. Red Mask Item Spawning & Collection
    s.lastItemSpawn += delta;
    if (s.lastItemSpawn >= 5.0 && s.items.length < 5) {
      s.lastItemSpawn = 0;
      const rx = (Math.random() - 0.5) * 44; // Range -22 to 22
      const rz = (Math.random() - 0.5) * 44;
      s.items.push({
        id: Math.random().toString(),
        pos: new THREE.Vector3(rx, 0, rz),
      });
    }

    // Check item pickup collision
    for (let i = s.items.length - 1; i >= 0; i--) {
      const item = s.items[i];
      if (s.pos.distanceTo(item.pos) < 1.8) {
        s.hp = Math.min(5, s.hp + 1); // Restore 1 life, max 5
        s.specialEnergy = Math.min(100, s.specialEnergy + 25); // Restore 25% special energy
        s.score += 150; // Give bonus score
        sfx.playSpecial(); // Play special rewarding SFX
        s.items.splice(i, 1);
      }
    }

    // 5. Update Enemies
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const en = s.enemies[i];

      // Update timer states
      if (en.flashRedTimer > 0) en.flashRedTimer -= delta;

      // Check if enemy is currently dying (flying out + flashing white animation)
      if (en.isDying) {
        en.dyingTimer -= delta;
        // Fly upwards and away
        en.pos.y += 12 * delta;
        en.pos.addScaledVector(en.knockbackVel, delta);
        if (en.dyingTimer <= 0) {
          s.enemies.splice(i, 1);
        }
        continue;
      }

      // Check standard defeat condition
      if (en.hp <= 0 && !en.isDying) {
        s.score += en.type === 'demon' ? 250 : 100;
        s.specialEnergy = Math.min(100, s.specialEnergy + 10);
        s.defeatedCount = (s.defeatedCount || 0) + 1;
        
        // Initiate flying/flashing death sequence
        en.isDying = true;
        en.dyingTimer = 0.6; // 0.6s flyout time
        const awayDir = new THREE.Vector3().subVectors(en.pos, s.pos).normalize();
        awayDir.y = 0;
        en.knockbackVel = awayDir.multiplyScalar(15.5); // high flying speed
        continue;
      }

      // Handle standard movement or knockback
      if (en.knockbackTimer > 0) {
        en.knockbackTimer -= delta;
        en.pos.addScaledVector(en.knockbackVel, delta);
        en.pos.x = THREE.MathUtils.clamp(en.pos.x, -24, 24);
        en.pos.z = THREE.MathUtils.clamp(en.pos.z, -24, 24);
      } else {
        // Normal seeking player behavior
        const dir = new THREE.Vector3().subVectors(s.pos, en.pos).normalize();
        dir.y = 0;
        en.pos.addScaledVector(dir, en.speed * delta);
        
        // Face player direction
        en.facingLeft = dir.x < 0;
        en.animRow = 1; // Walk row
      }

      // Update enemy animation frames
      en.animTimer += delta;
      const animFps = en.animRow === 1 ? 8 : 4;
      if (en.animTimer >= 1 / animFps) {
        en.animTimer = 0;
        en.frame = (en.frame + 1) % 4;
      }

      // Check player collision
      if (s.invulnerableTimer <= 0 && en.pos.distanceTo(s.pos) < 1.6) {
        s.hp -= 1; // Lose 1 hit life
        s.invulnerableTimer = 1.0;
        sfx.playHit();
        en.flashRedTimer = 0.4; // Flash red on attacking

        if (s.hp <= 0) {
          s.hp = 0;
          onGameOver();
        }
      }
    }

    // Throttled UI state sync
    onUpdateStats(s.score, Math.max(0, s.hp), Math.floor(s.specialEnergy), s.wave);

    // Sync enemies and items array to state for render
    if (Math.random() < 0.3) {
      setEnemies([...s.enemies]);
      setItems([...s.items]);
      setBosses(s.bosses.map((b) => ({ ...b })));
      setFireballs([...s.fireballs]);
      setPortal(s.portal ? s.portal.clone() : null);
    }
  });

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[15, 25, 15]} intensity={1.2} castShadow />
      <pointLight position={[playerPos.x, 5, playerPos.z]} intensity={isSpecialActive ? 3 : 1} color={isSpecialActive ? '#ffd166' : '#e11d48'} distance={20} />

      <GroundPlane />

      {/* Render 45 randomly scattered interactive grass tiles */}
      {grassPositions.map((gPos, idx) => (
        <GrassItem key={idx} pos={gPos} playerPos={playerPos} />
      ))}

      <BillboardCharacter playerPos={playerPos} animRow={animRow} facingLeft={facingLeft} isSpecialActive={isSpecialActive} />

      {bosses.map((b) => (
        <BillboardBoss key={b.id} boss={b} />
      ))}

      {fireballs.map((fb) => (
        <FallingFireball key={fb.id} fireball={fb} />
      ))}

      {portal && <WarpPortal pos={portal} />}

      {enemies.map((en) => (
        <BillboardEnemy key={en.id} enemy={en} />
      ))}

      {items.map((item) => (
        <BillboardItem key={item.id} pos={item.pos} />
      ))}

      <MagicalParticles isSpecialActive={isSpecialActive} playerPos={playerPos} />
    </>
  );
};

export const GameCanvas3D: React.FC<Game3DProps> = ({ keys, onExitToMenu }) => {
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(5); // 5 lives
  const [specialEnergy, setSpecialEnergy] = useState(100);
  const [wave, setWave] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [gameCleared, setGameCleared] = useState(false);
  const [highScore, setHighScore] = useState(() => {
    if (typeof localStorage !== 'undefined') {
      return parseInt(localStorage.getItem('dansai_highscore') || '0', 10);
    }
    return 0;
  });

  // ESC Key listener to pause/unpause the game
  useEffect(() => {
    const handleEscKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sfx.playSelect();
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleEscKey);
    return () => {
      window.removeEventListener('keydown', handleEscKey);
    };
  }, []);

  const handleUpdateStats = useCallback((s: number, h: number, sp: number, w: number) => {
    setScore(s);
    setHp(h);
    setSpecialEnergy(sp);
    setWave(w);
  }, []);

  const handleGameOver = useCallback(() => {
    setGameOver(true);
    setScore((curr) => {
      if (curr > highScore) {
        setHighScore(curr);
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('dansai_highscore', curr.toString());
        }
      }
      return curr;
    });
  }, [highScore]);

  const handleGameCleared = useCallback(() => {
    setGameCleared(true);
    setScore((curr) => {
      if (curr > highScore) {
        setHighScore(curr);
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('dansai_highscore', curr.toString());
        }
      }
      return curr;
    });
  }, [highScore]);

  const restartGame = () => {
    sfx.playSelect();
    setScore(0);
    setHp(5);
    setSpecialEnergy(100);
    setWave(1);
    setGameOver(false);
    setGameCleared(false);
    setIsPaused(false);
    // Force re-mount canvas to reset ThreeJS refs cleanly
    window.location.reload();
  };

  return (
    <div className="w-full h-screen bg-black relative flex flex-col overflow-hidden select-none font-sans">
      
      {/* Top HUD Overlay matching Dan Sai Adventure Theme */}
      <div className="absolute top-0 left-0 right-0 p-4 md:p-6 flex justify-between items-start z-20 pointer-events-none">
        
        {/* Left Stats: HP & Special */}
        <div className="flex flex-col gap-2 w-[210px] sm:w-[270px] pointer-events-auto bg-[#141414]/90 p-3.5 rounded border-l-4 border-[#e11d48] backdrop-blur-md shadow-2xl">
          <div className="flex justify-between text-xs font-bold text-gray-300">
            <span>พลังชีวิต (HP)</span>
            <span className="text-[#e11d48] font-bold font-mono">{hp} / 5</span>
          </div>
          {/* 5 life indicator segments representing hits */}
          <div className="flex items-center gap-1.5 my-1">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className={`h-4 flex-1 rounded border transition-all duration-300 ${
                  idx < hp
                    ? "bg-[#e11d48] border-[#ff4d6d] shadow-[0_0_8px_rgba(225,29,72,0.6)]"
                    : "bg-[#222]/80 border-[#333]"
                }`}
              />
            ))}
          </div>

          <div className="flex justify-between text-xs font-bold text-gray-300 mt-1">
            <span className="flex items-center gap-1"><Zap size={12} className="text-[#ffd166]" /> สกิลเต้น (DANCE [O/{keys.special}])</span>
            <span className="text-[#ffd166] font-mono">{specialEnergy}%</span>
          </div>
          <div className="w-full bg-[#222] h-2 rounded-full overflow-hidden border border-[#333]">
            <div
              className={`h-full transition-all duration-200 ${specialEnergy >= 40 ? 'bg-[#ffd166] shadow-[0_0_10px_#ffd166]' : 'bg-[#ffd166]/50'}`}
              style={{ width: `${specialEnergy}%` }}
            ></div>
          </div>
        </div>

        {/* Center Wave & Score */}
        <div className="flex flex-col items-center bg-[#141414]/90 px-6 py-3 rounded border-b-2 border-[#e11d48] backdrop-blur-md shadow-2xl">
          <div className="text-[11px] text-[#e11d48] font-bold tracking-[3px] uppercase flex items-center gap-1">
            <Sparkles size={12} /> WAVE {wave}
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">{score.toLocaleString()}</div>
        </div>

        {/* Right Menu Buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => { sfx.playSelect(); setIsPaused(!isPaused); }}
            className="p-2.5 bg-[#141414]/90 hover:bg-[#222] text-white rounded border border-[#333] transition-colors"
            title={isPaused ? "เล่นต่อ" : "พักเกม"}
          >
            {isPaused ? <Play size={20} className="text-[#e11d48]" /> : <Pause size={20} />}
          </button>
          <button
            onClick={restartGame}
            className="p-2.5 bg-[#141414]/90 hover:bg-[#222] text-white rounded border border-[#333] transition-colors"
            title="เริ่มใหม่"
          >
            <RotateCcw size={20} />
          </button>
          <button
            onClick={() => { sfx.playSelect(); onExitToMenu(); }}
            className="p-2.5 bg-[#141414]/90 hover:bg-[#e11d48] text-white rounded border border-[#333] transition-colors"
            title="กลับเมนูหลัก"
          >
            <Home size={20} />
          </button>
        </div>
      </div>

      {/* Bottom Controls Reminder Bar */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 hidden md:flex items-center gap-4 bg-[#141414]/85 px-6 py-2.5 rounded-full border border-[#333] text-xs text-[#aaa] font-mono backdrop-blur-md pointer-events-none shadow-xl">
        <span>เดิน 8 ทิศ: <strong className="text-white">WASD / Arrow Keys</strong></span>
        <span>•</span>
        <span>ต่อย/โจมตี: <strong className="text-[#e11d48]">[P / {keys.attack}]</strong></span>
        <span>•</span>
        <span>เต้นสร้างสกิล: <strong className="text-[#ffd166]">[O / {keys.special}]</strong></span>
        <span>•</span>
        <span>กระโดด: <strong className="text-white">[SPACE]</strong></span>
      </div>

      {/* ThreeJS Fiber Canvas */}
      <div className="flex-1 w-full h-full relative cursor-crosshair">
        <Canvas shadows camera={{ position: [0, 8, 11], fov: 50 }}>
          <GameScene
            keys={keys}
            isPaused={isPaused}
            gameOver={gameOver || gameCleared}
            onUpdateStats={handleUpdateStats}
            onGameOver={handleGameOver}
            onGameCleared={handleGameCleared}
          />
        </Canvas>
      </div>

      {/* Pause Menu Modal */}
      {isPaused && !gameOver && !gameCleared && (
        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-30 animate-fadeIn backdrop-blur-sm">
          <h2 className="text-4xl font-black text-[#e11d48] tracking-widest uppercase mb-6 drop-shadow-[0_0_15px_#e11d48]">
            พักเกม / PAUSED
          </h2>
          <div className="flex flex-col gap-3 w-64">
            <button
              onClick={() => { sfx.playSelect(); setIsPaused(false); }}
              className="py-3 px-6 bg-[#e11d48] hover:bg-[#ff4d6d] text-white font-bold tracking-wider uppercase transition-all shadow-[0_0_15px_rgba(225,29,72,0.5)] rounded"
            >
              เล่นต่อ (RESUME)
            </button>
            <button
              onClick={restartGame}
              className="py-3 px-6 bg-[#222] hover:bg-[#333] text-white font-bold tracking-wider uppercase transition-all border border-[#444] rounded"
            >
              เริ่มใหม่ (RESTART)
            </button>
            <button
              onClick={() => { sfx.playSelect(); onExitToMenu(); }}
              className="py-3 px-6 bg-transparent hover:text-[#e11d48] text-gray-400 font-bold tracking-wider uppercase transition-all"
            >
              กลับเมนูหลัก (MAIN MENU)
            </button>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameOver && !gameCleared && (
        <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-30 animate-fadeIn backdrop-blur-md">
          <ShieldAlert size={68} className="text-[#e11d48] mb-4 animate-bounce" />
          <h2 className="text-5xl font-black text-[#e11d48] tracking-wider uppercase mb-2 drop-shadow-[0_0_25px_#e11d48]">
            จบเกม! / GAME OVER
          </h2>
          <div className="text-base text-gray-300 tracking-[5px] uppercase mb-8">การผจญภัยในด่านซ้ายสิ้นสุดลง</div>
          
          <div className="bg-[#141414] border-l-4 border-[#e11d48] p-6 rounded mb-8 w-80 text-center shadow-2xl">
            <div className="text-xs text-gray-400 mb-1">คะแนนรอบนี้</div>
            <div className="text-4xl font-black text-[#e11d48] font-mono mb-4">{score.toLocaleString()}</div>
            <div className="text-xs text-gray-400 mb-1 flex items-center justify-center gap-1"><Trophy size={14} className="text-[#ffd166]" /> สถิติสูงสุด</div>
            <div className="text-xl font-bold text-gray-200 font-mono">{highScore.toLocaleString()}</div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={restartGame}
              className="py-3.5 px-8 bg-[#e11d48] hover:bg-[#ff4d6d] text-white font-bold tracking-wider uppercase transition-all shadow-[0_0_20px_rgba(225,29,72,0.6)] rounded text-lg hover:scale-105 cursor-pointer"
            >
              เล่นอีกครั้ง (PLAY AGAIN)
            </button>
            <button
              onClick={() => { sfx.playSelect(); onExitToMenu(); }}
              className="py-3.5 px-8 bg-[#222] hover:bg-[#333] text-white font-bold tracking-wider uppercase transition-all border border-[#444] rounded text-lg cursor-pointer"
            >
              เมนูหลัก (MENU)
            </button>
          </div>
        </div>
      )}

      {/* Game Cleared / Victory Ending Modal */}
      {gameCleared && (
        <EndingRPGScreen
          score={score}
          highScore={highScore}
          onRestart={restartGame}
          onExitToMenu={onExitToMenu}
        />
      )}
    </div>
  );
};
