export interface KeyMappings {
  moveUp: string;
  moveDown: string;
  moveLeft: string;
  moveRight: string;
  attack: string;
  special: string;
  jump: string;
}

export const DEFAULT_KEYS: KeyMappings = {
  moveUp: 'W',
  moveDown: 'S',
  moveLeft: 'A',
  moveRight: 'D',
  attack: 'P',
  special: 'O',
  jump: 'SPACE',
};

export type ScreenState = 'menu' | 'game' | 'credits';
export type MenuAction = 'start' | 'options' | 'exit';

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  specialEnergy: number;
  maxSpecialEnergy: number;
  isJumping: boolean;
  facing: 'left' | 'right';
  isAttacking: boolean;
  attackTimer: number;
  isSpecialActive: boolean;
  specialTimer: number;
  invulnerableTimer: number;
  score: number;
  combo: number;
}

export interface Enemy {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  speed: number;
  type: 'ghost' | 'shaman' | 'demon';
  color: string;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
}
