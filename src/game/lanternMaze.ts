/**
 * Tilt-Physics Marble Labyrinth Engine (formerly Lantern Maze -> Marble Maze).
 * Features:
 * - Smooth 2D rigid-body marble physics (gravity from phone tilt / drag / keys)
 * - Elastic Hero-vs-Blocker & Blocker-vs-Blocker marble collisions so players
 *   must maneuver heavy obstacle marbles into side alcoves out of their path
 * - Brass Bumper Pegs that ricochet marbles cleanly
 * - Trap Pits that can be plugged permanently by rolling a Blocker Marble into them
 * - Recessed Exit Hole with rim-capture physics
 */

export interface WallRect {
  x: number; // normalized 0..1 of board interior
  y: number;
  w: number;
  h: number;
}

export interface MarbleBody {
  id: number;
  kind: 'hero' | 'blocker';
  x: number; // normalized 0..1
  y: number;
  vx: number;
  vy: number;
  r: number; // normalized radius
  mass: number;
  active: boolean; // false if a blocker plugged a pit
}

export interface HoleNode {
  x: number;
  y: number;
  r: number;
  kind: 'exit' | 'trap';
  plugged: boolean;
}

export interface BumperPeg {
  x: number;
  y: number;
  r: number;
  flash: number; // 0..1 visual flash decay
}

export interface MarbleLevelDef {
  level: number;
  title: string;
  parSec: number;
  heroStart: [number, number];
  exitHole: [number, number];
  blockers: [number, number][];
  traps: [number, number][];
  bumpers: [number, number][];
  /** Walls defined on a clean 10x10 coordinate grid (0..10), normalized automatically */
  walls: [number, number, number, number][]; // [x, y, w, h] in 0..10 units
}

export interface MarbleMazeState {
  level: number;
  title: string;
  parSec: number;
  marbles: MarbleBody[];
  holes: HoleNode[];
  bumpers: BumperPeg[];
  walls: WallRect[];
  tiltX: number; // -1..1
  tiltY: number; // -1..1
  elapsedMs: number;
  started: boolean;
  score: number;
  collisions: number;
  trapsPlugged: number;
  levelCleared: boolean;
  fellInTrap: boolean;
  /** Animation progress 0..1 when hero marble spirals into exit hole */
  sinkProgress: number;
}

export interface PhysicsStepEvents {
  marbleClack: number; // collision speed 0..1
  wallBump: number;
  bumperHit: boolean;
  trapPlugged: boolean;
  fellInTrap: boolean;
  reachedExit: boolean;
}

const HERO_RADIUS = 0.038;
const BLOCKER_RADIUS = 0.044;
const EXIT_RADIUS = 0.052;
const TRAP_RADIUS = 0.046;
const BUMPER_RADIUS = 0.032;

export const MARBLE_LEVELS: readonly MarbleLevelDef[] = [
  {
    level: 1,
    title: 'First Alcove',
    parSec: 16,
    heroStart: [1.5, 1.5],
    exitHole: [8.5, 8.5],
    blockers: [[5.2, 5.0]],
    traps: [],
    bumpers: [],
    walls: [
      // Corridor with a generous upper-right alcove to roll the blocker out of the way
      [0.0, 3.2, 6.4, 0.55],
      [3.6, 6.4, 6.4, 0.55],
    ],
  },
  {
    level: 2,
    title: 'Twin Gatekeepers',
    parSec: 22,
    heroStart: [1.3, 1.3],
    exitHole: [8.6, 8.6],
    blockers: [
      [4.5, 2.0],
      [5.5, 8.0],
    ],
    traps: [],
    bumpers: [[5.0, 5.0]],
    walls: [
      [0.0, 3.3, 4.0, 0.5],
      [6.0, 3.3, 4.0, 0.5],
      [3.2, 6.2, 3.8, 0.5],
      [0.0, 6.2, 1.6, 0.5],
    ],
  },
  {
    level: 3,
    title: 'Plug the Pit',
    parSec: 26,
    heroStart: [1.3, 1.3],
    exitHole: [8.7, 8.6],
    blockers: [
      [4.8, 1.8],
      [2.2, 5.2],
    ],
    traps: [[5.0, 5.0]],
    bumpers: [[7.8, 2.2]],
    walls: [
      [0.0, 3.4, 3.6, 0.5],
      [6.4, 3.4, 3.6, 0.5],
      [3.4, 6.6, 6.6, 0.5],
    ],
  },
  {
    level: 4,
    title: 'Switchback Hall',
    parSec: 30,
    heroStart: [1.2, 1.2],
    exitHole: [8.8, 8.8],
    blockers: [
      [7.4, 1.5],
      [2.8, 4.8],
      [6.6, 8.1],
    ],
    traps: [[5.0, 4.8]],
    bumpers: [
      [8.4, 4.8],
      [1.6, 8.2],
    ],
    walls: [
      [0.0, 2.8, 7.2, 0.48],
      [2.8, 6.3, 7.2, 0.48],
    ],
  },
  {
    level: 5,
    title: 'The Courtyard Vault',
    parSec: 34,
    heroStart: [1.2, 8.8],
    exitHole: [8.8, 1.2],
    blockers: [
      [3.4, 6.6],
      [6.6, 3.4],
      [5.0, 5.0],
    ],
    traps: [
      [2.2, 2.2],
      [7.8, 7.8],
    ],
    bumpers: [
      [5.0, 1.8],
      [5.0, 8.2],
    ],
    walls: [
      [2.8, 2.8, 0.48, 2.6],
      [6.7, 4.6, 0.48, 2.6],
      [2.8, 2.8, 2.4, 0.48],
      [4.8, 6.72, 2.38, 0.48],
    ],
  },
  {
    level: 6,
    title: 'Pinball Sluice',
    parSec: 36,
    heroStart: [1.3, 5.0],
    exitHole: [8.7, 5.0],
    blockers: [
      [3.6, 5.0],
      [6.2, 2.6],
      [6.2, 7.4],
    ],
    traps: [
      [5.0, 3.4],
      [5.0, 6.6],
    ],
    bumpers: [
      [3.2, 2.0],
      [3.2, 8.0],
      [7.6, 5.0],
    ],
    walls: [
      [2.2, 0.0, 0.48, 3.4],
      [2.2, 6.6, 0.48, 3.4],
      [7.2, 0.0, 0.48, 3.1],
      [7.2, 6.9, 0.48, 3.1],
    ],
  },
  {
    level: 7,
    title: 'Spiral Chamber',
    parSec: 40,
    heroStart: [1.1, 1.1],
    exitHole: [5.0, 5.0],
    blockers: [
      [8.4, 2.4],
      [7.6, 8.4],
      [1.8, 7.4],
      [5.0, 2.8],
    ],
    traps: [
      [8.6, 5.2],
      [3.2, 7.6],
    ],
    bumpers: [
      [5.0, 8.4],
      [2.6, 4.2],
    ],
    walls: [
      [0.0, 2.3, 7.4, 0.46],
      [7.2, 2.3, 0.46, 5.4],
      [2.4, 7.24, 5.26, 0.46],
      [2.4, 4.2, 0.46, 3.5],
      [2.4, 4.2, 3.2, 0.46],
    ],
  },
  {
    level: 8,
    title: 'Grand Foundry',
    parSec: 44,
    heroStart: [1.2, 1.2],
    exitHole: [8.8, 8.8],
    blockers: [
      [4.2, 1.5],
      [7.5, 4.2],
      [2.5, 5.8],
      [5.8, 8.4],
    ],
    traps: [
      [5.0, 3.2],
      [5.0, 6.8],
      [7.8, 1.8],
    ],
    bumpers: [
      [2.0, 3.6],
      [8.0, 6.4],
      [5.0, 5.0],
    ],
    walls: [
      [0.0, 2.6, 3.4, 0.46],
      [6.4, 2.6, 3.6, 0.46],
      [3.2, 4.8, 3.6, 0.46],
      [0.0, 7.0, 3.6, 0.46],
      [6.6, 7.0, 3.4, 0.46],
    ],
  },
];

export function createMarbleMazeState(
  level = 1,
  carryScore = 0,
): MarbleMazeState {
  const def = MARBLE_LEVELS[(Math.max(1, level) - 1) % MARBLE_LEVELS.length];
  const walls: WallRect[] = def.walls.map(([x, y, w, h]) => ({
    x: x / 10,
    y: y / 10,
    w: w / 10,
    h: h / 10,
  }));

  let nextId = 1;
  const marbles: MarbleBody[] = [
    {
      id: nextId++,
      kind: 'hero',
      x: def.heroStart[0] / 10,
      y: def.heroStart[1] / 10,
      vx: 0,
      vy: 0,
      r: HERO_RADIUS,
      mass: 1.0,
      active: true,
    },
    ...def.blockers.map(([bx, by]) => ({
      id: nextId++,
      kind: 'blocker' as const,
      x: bx / 10,
      y: by / 10,
      vx: 0,
      vy: 0,
      r: BLOCKER_RADIUS,
      mass: 1.55,
      active: true,
    })),
  ];

  const holes: HoleNode[] = [
    {
      x: def.exitHole[0] / 10,
      y: def.exitHole[1] / 10,
      r: EXIT_RADIUS,
      kind: 'exit',
      plugged: false,
    },
    ...def.traps.map(([tx, ty]) => ({
      x: tx / 10,
      y: ty / 10,
      r: TRAP_RADIUS,
      kind: 'trap' as const,
      plugged: false,
    })),
  ];

  const bumpers: BumperPeg[] = def.bumpers.map(([px, py]) => ({
    x: px / 10,
    y: py / 10,
    r: BUMPER_RADIUS,
    flash: 0,
  }));

  return {
    level,
    title: def.title,
    parSec: def.parSec,
    marbles,
    holes,
    bumpers,
    walls,
    tiltX: 0,
    tiltY: 0,
    elapsedMs: 0,
    started: false,
    score: carryScore,
    collisions: 0,
    trapsPlugged: 0,
    levelCleared: false,
    fellInTrap: false,
    sinkProgress: 0,
  };
}

export function computeMarbleLevelPoints(state: MarbleMazeState): number {
  const sec = Math.max(1, state.elapsedMs / 1000);
  const speedRatio = Math.min(1.5, state.parSec / sec);
  const base = 42 + state.level * 12;
  const speedBonus = Math.round(speedRatio * 24);
  const plugBonus = state.trapsPlugged * 18;
  return Math.max(25, base + speedBonus + plugBonus);
}

/**
 * Advances marble labyrinth physics by `dtSec` using 3 sub-steps for rock-solid
 * wall and marble-to-marble collision resolution with zero tunneling.
 */
export function stepMarblePhysics(
  state: MarbleMazeState,
  dtSec: number,
): PhysicsStepEvents {
  const events: PhysicsStepEvents = {
    marbleClack: 0,
    wallBump: 0,
    bumperHit: false,
    trapPlugged: false,
    fellInTrap: false,
    reachedExit: false,
  };

  // Decay bumper flash
  for (const b of state.bumpers) {
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dtSec * 3.5);
  }

  if (state.levelCleared) {
    state.sinkProgress = Math.min(1, state.sinkProgress + dtSec * 2.6);
    const hero = state.marbles[0];
    const exit = state.holes[0];
    hero.x += (exit.x - hero.x) * Math.min(1, dtSec * 12);
    hero.y += (exit.y - hero.y) * Math.min(1, dtSec * 12);
    return events;
  }

  if (state.fellInTrap) {
    return events;
  }

  const clampedDt = Math.min(0.04, Math.max(0.001, dtSec));
  if (Math.hypot(state.tiltX, state.tiltY) > 0.04) {
    state.started = true;
  }
  if (state.started) {
    state.elapsedMs += clampedDt * 1000;
  }

  const SUBSTEPS = 3;
  const subDt = clampedDt / SUBSTEPS;
  const GRAVITY = 1.65; // normalized board units / s^2
  const HERO_DRAG = 0.986;
  const BLOCKER_DRAG = 0.974; // blocker marbles feel slightly heavier/grippier
  const WALL_RESTITUTION = 0.36;
  const MARBLE_RESTITUTION = 0.78;

  for (let s = 0; s < SUBSTEPS; s++) {
    // 1. Apply tilt gravity + rolling friction
    for (const m of state.marbles) {
      if (!m.active) continue;
      const gScale = m.kind === 'hero' ? 1.0 : 0.72;
      m.vx += state.tiltX * GRAVITY * gScale * subDt;
      m.vy += state.tiltY * GRAVITY * gScale * subDt;

      // Gentle rim gravity pull when near an open hole
      for (const h of state.holes) {
        if (h.plugged) continue;
        // Blockers cannot fall into the Exit Hole (only hero exits!)
        if (h.kind === 'exit' && m.kind === 'blocker') continue;
        const dx = h.x - m.x;
        const dy = h.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.0001 && dist < h.r * 1.45) {
          const pull = (1 - dist / (h.r * 1.45)) * 1.15;
          m.vx += (dx / dist) * pull * subDt;
          m.vy += (dy / dist) * pull * subDt;
        }
      }

      const drag = m.kind === 'hero' ? HERO_DRAG : BLOCKER_DRAG;
      const damp = Math.pow(drag, subDt * 60);
      m.vx *= damp;
      m.vy *= damp;

      // Clamp max velocity to prevent tunneling
      const spd = Math.hypot(m.vx, m.vy);
      if (spd > 1.35) {
        m.vx = (m.vx / spd) * 1.35;
        m.vy = (m.vy / spd) * 1.35;
      }

      m.x += m.vx * subDt;
      m.y += m.vy * subDt;
    }

    // 2. Marble-vs-Marble elastic collisions (maneuver blockers out of your path!)
    for (let i = 0; i < state.marbles.length; i++) {
      const a = state.marbles[i];
      if (!a.active) continue;
      for (let j = i + 1; j < state.marbles.length; j++) {
        const b = state.marbles[j];
        if (!b.active) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.r + b.r;
        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;
          const totalInvMass = 1 / a.mass + 1 / b.mass;

          // Positional separation weighted by inverse mass
          a.x -= nx * overlap * ((1 / a.mass) / totalInvMass);
          a.y -= ny * overlap * ((1 / a.mass) / totalInvMass);
          b.x += nx * overlap * ((1 / b.mass) / totalInvMass);
          b.y += ny * overlap * ((1 / b.mass) / totalInvMass);

          // Relative velocity along normal
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const impulse = (-(1 + MARBLE_RESTITUTION) * velAlongNormal) / totalInvMass;
            a.vx -= (impulse / a.mass) * nx;
            a.vy -= (impulse / a.mass) * ny;
            b.vx += (impulse / b.mass) * nx;
            b.vy += (impulse / b.mass) * ny;
            const impact = Math.min(1, Math.abs(velAlongNormal) * 2.2);
            if (impact > 0.14) {
              events.marbleClack = Math.max(events.marbleClack, impact);
              state.collisions += 1;
            }
          }
        }
      }
    }

    // 3. Marble-vs-Bumper Peg collisions (spring ricochet!)
    for (const m of state.marbles) {
      if (!m.active) continue;
      for (const peg of state.bumpers) {
        const dx = m.x - peg.x;
        const dy = m.y - peg.y;
        const dist = Math.hypot(dx, dy);
        const minDist = m.r + peg.r;
        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          m.x = peg.x + nx * minDist;
          m.y = peg.y + ny * minDist;
          const vn = m.vx * nx + m.vy * ny;
          if (vn < 0) {
            m.vx -= 1.85 * vn * nx;
            m.vy -= 1.85 * vn * ny;
            // Small crisp brass kick
            m.vx += nx * 0.14;
            m.vy += ny * 0.14;
            peg.flash = 1;
            events.bumperHit = true;
          }
        }
      }
    }

    // 4. Marble-vs-Internal Walls (circle vs AABB) + Outer Tray Bounds
    for (const m of state.marbles) {
      if (!m.active) continue;

      // Outer bounds [0..1]
      if (m.x < m.r) {
        m.x = m.r;
        if (m.vx < -0.18) events.wallBump = Math.max(events.wallBump, Math.min(1, -m.vx));
        m.vx = -m.vx * WALL_RESTITUTION;
      } else if (m.x > 1 - m.r) {
        m.x = 1 - m.r;
        if (m.vx > 0.18) events.wallBump = Math.max(events.wallBump, Math.min(1, m.vx));
        m.vx = -m.vx * WALL_RESTITUTION;
      }
      if (m.y < m.r) {
        m.y = m.r;
        if (m.vy < -0.18) events.wallBump = Math.max(events.wallBump, Math.min(1, -m.vy));
        m.vy = -m.vy * WALL_RESTITUTION;
      } else if (m.y > 1 - m.r) {
        m.y = 1 - m.r;
        if (m.vy > 0.18) events.wallBump = Math.max(events.wallBump, Math.min(1, m.vy));
        m.vy = -m.vy * WALL_RESTITUTION;
      }

      // Internal wall rectangles
      for (const w of state.walls) {
        const closestX = Math.max(w.x, Math.min(m.x, w.x + w.w));
        const closestY = Math.max(w.y, Math.min(m.y, w.y + w.h));
        const dx = m.x - closestX;
        const dy = m.y - closestY;
        const distSq = dx * dx + dy * dy;
        if (distSq < m.r * m.r) {
          const dist = Math.sqrt(distSq);
          let nx = 0;
          let ny = 0;
          let pen = 0;
          if (dist > 0.00001) {
            nx = dx / dist;
            ny = dy / dist;
            pen = m.r - dist;
          } else {
            // Center inside rect fallback
            const left = m.x - w.x;
            const right = w.x + w.w - m.x;
            const top = m.y - w.y;
            const bottom = w.y + w.h - m.y;
            const minSide = Math.min(left, right, top, bottom);
            if (minSide === left) { nx = -1; pen = left + m.r; }
            else if (minSide === right) { nx = 1; pen = right + m.r; }
            else if (minSide === top) { ny = -1; pen = top + m.r; }
            else { ny = 1; pen = bottom + m.r; }
          }
          m.x += nx * pen;
          m.y += ny * pen;
          const vn = m.vx * nx + m.vy * ny;
          if (vn < 0) {
            if (-vn > 0.18) {
              events.wallBump = Math.max(events.wallBump, Math.min(1, -vn));
            }
            m.vx -= (1 + WALL_RESTITUTION) * vn * nx;
            m.vy -= (1 + WALL_RESTITUTION) * vn * ny;
          }
        }
      }
    }

    // 5. Hole capture checks (Exit Hole & Trap Pits)
    for (const m of state.marbles) {
      if (!m.active) continue;
      for (const h of state.holes) {
        if (h.plugged) continue;
        const dist = Math.hypot(m.x - h.x, m.y - h.y);
        if (h.kind === 'exit') {
          if (m.kind === 'hero' && dist < h.r * 0.72) {
            state.levelCleared = true;
            state.score = Math.min(488, state.score + computeMarbleLevelPoints(state));
            events.reachedExit = true;
            return events;
          }
        } else if (h.kind === 'trap') {
          if (dist < h.r * 0.68) {
            if (m.kind === 'blocker') {
              // Blocker marble plugs the trap pit permanently!
              m.active = false;
              h.plugged = true;
              state.trapsPlugged += 1;
              events.trapPlugged = true;
            } else {
              // Hero fell into an unplugged trap pit
              state.fellInTrap = true;
              events.fellInTrap = true;
              return events;
            }
          }
        }
      }
    }
  }

  return events;
}
