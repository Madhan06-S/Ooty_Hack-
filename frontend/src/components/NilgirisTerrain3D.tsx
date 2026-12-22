import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { AlertTriangle, Box, Layers } from 'lucide-react';
import type { AuditSiteRow, Region } from '../types/data';

interface NilgirisTerrainProps {
  sites: AuditSiteRow[];
  selectedSiteId: string | null;
  onSelectSite: (site: AuditSiteRow) => void;
  hotspotSiteId?: string;
}

interface PositionedSite {
  site: AuditSiteRow;
  x: number;
  z: number;
  surfaceY: number;
  pinHeight: number;
  normElev: number;
  color: string;
  statusLabel: string;
  svgX: number;
  svgY: number;
}

function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function getSiteStatus(
  site: AuditSiteRow,
  hotspotSiteId?: string
): { color: string; statusLabel: string } {
  const isLoss =
    site.site_id === hotspotSiteId ||
    site.reason.toLowerCase().includes('loss');
  if (isLoss) return { color: '#E05A47', statusLabel: 'Genuine Loss' };
  if (site.selected_for_audit)
    return { color: '#E09F3E', statusLabel: 'Audit Selected' };
  return { color: '#2EAD78', statusLabel: 'Not selected' };
}

function ridgeRelief(x: number, z: number): number {
  const r1 = Math.sin(x * 0.52 + 0.4) * Math.cos(z * 0.62 - 0.2) * 0.34;
  const r2 = Math.sin(x * 1.15 - z * 0.85) * 0.14;
  const valleyCarve = Math.exp(-Math.pow(z + 1.55, 2) * 0.7) * -0.22 +
    Math.exp(-Math.pow(z - 1.55, 2) * 0.7) * -0.2;
  return r1 + r2 + valleyCarve;
}

interface AnchorPoint {
  x: number;
  z: number;
  elevY: number;
}

function sampleTerrainHeight(
  vx: number,
  vz: number,
  anchors: AnchorPoint[]
): number {
  let wSum = 0.015;
  let hSum = 0.32 * 0.015;
  for (const a of anchors) {
    const dx = vx - a.x;
    const dz = vz - a.z;
    const d2 = dx * dx + dz * dz + 0.55;
    const w = 1 / (d2 * d2);
    wSum += w;
    hSum += w * a.elevY;
  }
  const base = hSum / wSum;
  // Soften edges gently toward valley foothills so borders meet fog cleanly
  const edgeFadeX = Math.max(0, 1 - Math.pow(Math.abs(vx) / 7.4, 3.2));
  const edgeFadeZ = Math.max(0, 1 - Math.pow(Math.abs(vz) / 5.9, 3.2));
  const envelope = Math.min(1, edgeFadeX * edgeFadeZ + 0.18);
  return Math.max(0.06, (base + ridgeRelief(vx, vz)) * envelope);
}

function layoutSitesByRegion(
  sites: AuditSiteRow[],
  hotspotSiteId?: string
): PositionedSite[] {
  const byRegion: Record<Region, AuditSiteRow[]> = {
    NORTH: [],
    CENTRAL: [],
    SOUTH: [],
  };
  for (const s of sites) {
    byRegion[s.region].push(s);
  }

  const regionZCenter: Record<Region, number> = {
    NORTH: -2.9,
    CENTRAL: 0.0,
    SOUTH: 2.9,
  };

  const regionSvgBox: Record<Region, { x0: number; w: number }> = {
    NORTH: { x0: 26, w: 256 },
    CENTRAL: { x0: 302, w: 256 },
    SOUTH: { x0: 578, w: 256 },
  };

  const minElev = Math.min(...sites.map((s) => s.elevation_m), 600);
  const maxElev = Math.max(...sites.map((s) => s.elevation_m), 2100);
  const elevSpan = Math.max(maxElev - minElev, 1);

  const rawPlaced: {
    site: AuditSiteRow;
    x: number;
    z: number;
    normElev: number;
    elevY: number;
    svgX: number;
    svgY: number;
  }[] = [];

  (['NORTH', 'CENTRAL', 'SOUTH'] as Region[]).forEach((reg) => {
    const list = [...byRegion[reg]].sort((a, b) =>
      a.site_id.localeCompare(b.site_id)
    );
    const total = Math.max(list.length, 1);
    const svgBox = regionSvgBox[reg];

    list.forEach((site, idx) => {
      const normElev = (site.elevation_m - minElev) / elevSpan;
      const h1 = hashId(site.site_id);
      const h2 = hashId(`${site.site_id}-z`);

      // Deterministic phyllotaxis / contour cluster distribution in 3D space
      const t = (idx + 0.5) / total;
      const x = (t - 0.5) * 9.8 + (h1 - 0.5) * 0.72;
      const zSpread = (h2 - 0.5) * 1.95 + Math.sin(t * Math.PI * 3) * 0.32;
      const z = regionZCenter[reg] + zSpread;

      // 2D contour panel positions inside safe area (y: 96..328), never overlapping header or legend
      const angle = idx * 2.39996 + h1 * 0.4;
      const radial = 0.16 + 0.78 * (1 - normElev * 0.55) * Math.sqrt((idx + 0.6) / total);
      const svgCx = svgBox.x0 + svgBox.w * 0.5;
      const svgCy = 198;
      const clampedR = Math.min(radial, 0.92);
      const svgX = svgCx + Math.cos(angle) * (svgBox.w * 0.39) * clampedR;
      const svgY = svgCy + Math.sin(angle) * 96 * clampedR;

      rawPlaced.push({
        site,
        x,
        z,
        normElev,
        elevY: 0.25 + normElev * 1.85,
        svgX,
        svgY,
      });
    });
  });

  const anchors: AnchorPoint[] = rawPlaced.map((p) => ({
    x: p.x,
    z: p.z,
    elevY: p.elevY,
  }));

  return rawPlaced.map((p) => {
    const surfaceY = sampleTerrainHeight(p.x, p.z, anchors);
    const { color, statusLabel } = getSiteStatus(p.site, hotspotSiteId);
    return {
      site: p.site,
      x: p.x,
      z: p.z,
      surfaceY,
      pinHeight: 0.32 + p.normElev * 0.26,
      normElev: p.normElev,
      color,
      statusLabel,
      svgX: p.svgX,
      svgY: p.svgY,
    };
  });
}

function LowPolyMountainMesh({ points }: { points: PositionedSite[] }) {
  const { geometry, maxH } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(14.5, 11.4, 62, 48);
    geo.rotateX(-Math.PI / 2);

    const anchors: AnchorPoint[] = points.map((p) => ({
      x: p.x,
      z: p.z,
      elevY: 0.25 + p.normElev * 1.85,
    }));

    const pos = geo.attributes.position;
    let peak = 0.5;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const y = sampleTerrainHeight(vx, vz, anchors);
      pos.setY(i, y);
      if (y > peak) peak = y;
    }

    const colors = new Float32Array(pos.count * 3);
    const cValley = new THREE.Color('#0C1B13');
    const cLower = new THREE.Color('#163424');
    const cMid = new THREE.Color('#224F35');
    const cRidge = new THREE.Color('#346C49');
    const cPeak = new THREE.Color('#578466');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const hNorm = Math.min(1, Math.max(0, (pos.getY(i) - 0.08) / Math.max(peak - 0.08, 0.5)));
      if (hNorm < 0.22) {
        tmp.lerpColors(cValley, cLower, hNorm / 0.22);
      } else if (hNorm < 0.5) {
        tmp.lerpColors(cLower, cMid, (hNorm - 0.22) / 0.28);
      } else if (hNorm < 0.78) {
        tmp.lerpColors(cMid, cRidge, (hNorm - 0.5) / 0.28);
      } else {
        tmp.lerpColors(cRidge, cPeak, (hNorm - 0.78) / 0.22);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return { geometry: geo, maxH: peak };
  }, [points]);

  return (
    <group>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.86}
          metalness={0.05}
          flatShading
        />
      </mesh>
      <mesh geometry={geometry} position={[0, 0.004, 0]}>
        <meshBasicMaterial
          color="#38684D"
          wireframe
          transparent
          opacity={0.14}
        />
      </mesh>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshBasicMaterial color="#09100C" />
      </mesh>
      <pointLight position={[0, maxH + 2.4, 0]} intensity={0.4} color="#74B892" />
    </group>
  );
}

function InstancedForest({ points }: { points: PositionedSite[] }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  const trees = useMemo(() => {
    const anchors: AnchorPoint[] = points.map((p) => ({
      x: p.x,
      z: p.z,
      elevY: 0.25 + p.normElev * 1.85,
    }));

    const placed: { x: number; y: number; z: number; scale: number; tint: string }[] = [];
    const shades = ['#183B27', '#1E4A31', '#26573A', '#2D6342'];

    for (let i = 0; i < 290; i++) {
      const rx = (hashId(`tx-${i}`) - 0.5) * 12.6;
      const rz = (hashId(`tz-${i}`) - 0.5) * 9.8;
      // Avoid crowding directly onto site pins
      const tooClose = points.some((p) => {
        const dx = p.x - rx;
        const dz = p.z - rz;
        return dx * dx + dz * dz < 0.14;
      });
      if (tooClose) continue;

      const y = sampleTerrainHeight(rx, rz, anchors);
      if (y < 0.26 || y > 2.25) continue;

      const scale = 0.72 + hashId(`ts-${i}`) * 0.65;
      const tint = shades[i % shades.length];
      placed.push({ x: rx, y, z: rz, scale, tint });
      if (placed.length >= 210) break;
    }
    return placed;
  }, [points]);

  useEffect(() => {
    const trunkMesh = trunkRef.current;
    const crownMesh = crownRef.current;
    if (!trunkMesh || !crownMesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    trees.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 0.05 * t.scale, t.z);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 0.21 * t.scale, t.z);
      dummy.scale.set(t.scale, t.scale * 1.15, t.scale);
      dummy.updateMatrix();
      crownMesh.setMatrixAt(i, dummy.matrix);
      crownMesh.setColorAt(i, color.set(t.tint));
    });

    trunkMesh.instanceMatrix.needsUpdate = true;
    crownMesh.instanceMatrix.needsUpdate = true;
    if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
  }, [trees]);

  if (trees.length === 0) return null;

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]}>
        <cylinderGeometry args={[0.022, 0.032, 0.12, 5]} />
        <meshStandardMaterial color="#2D241C" roughness={0.95} flatShading />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, trees.length]}>
        <coneGeometry args={[0.11, 0.28, 5]} />
        <meshStandardMaterial roughness={0.85} flatShading />
      </instancedMesh>
    </group>
  );
}

function HotspotSpriteLabel({ text, position }: { text: string; position: [number, number, number] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const x = 12;
      const y = 12;
      const w = 336;
      const h = 56;
      const r = 14;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(28, 12, 10, 0.92)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#E05A47';
      ctx.stroke();

      ctx.font = 'bold 24px monospace';
      ctx.fillStyle = '#FFD9D2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [text]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <sprite position={position} scale={[1.65, 0.37, 1]}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

function PulsingHotspotPin({
  point,
  isSelected,
  onHover,
  onSelect,
}: {
  point: PositionedSite;
  isSelected: boolean;
  onHover: (p: PositionedSite | null) => void;
  onSelect: (site: AuditSiteRow) => void;
}) {
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const cycle = (t * 0.9) % 1;
    if (pulseRingRef.current) {
      const s = 1 + cycle * 2.2;
      pulseRingRef.current.scale.set(s, s, 1);
      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - cycle) * 0.78;
    }
    if (beaconMatRef.current) {
      beaconMatRef.current.emissiveIntensity = 0.85 + Math.sin(t * 4) * 0.35;
    }
  });

  const headY = point.pinHeight + 0.16;

  return (
    <group position={[point.x, point.surfaceY, point.z]}>
      {/* Ground halo + pulsing radar ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.12, 0.19, 24]} />
        <meshBasicMaterial color="#E05A47" transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
      <mesh
        ref={pulseRingRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, 0]}
      >
        <ringGeometry args={[0.14, 0.21, 28]} />
        <meshBasicMaterial color="#E05A47" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* Pin stem standing cleanly on terrain surface */}
      <mesh position={[0, headY / 2, 0]}>
        <cylinderGeometry args={[0.02, 0.026, headY, 8]} />
        <meshStandardMaterial color="#E05A47" emissive="#E05A47" emissiveIntensity={0.45} />
      </mesh>

      {/* Glowing pin head */}
      <mesh
        position={[0, headY, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHover(point);
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
          onHover(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(point.site);
        }}
      >
        <sphereGeometry args={[isSelected ? 0.18 : 0.155, 16, 16]} />
        <meshStandardMaterial
          ref={beaconMatRef}
          color="#FF6B57"
          emissive="#E05A47"
          emissiveIntensity={1.0}
          roughness={0.22}
        />
      </mesh>

      <HotspotSpriteLabel
        text={`${point.site.site_id} · Loss`}
        position={[0, headY + 0.34, 0]}
      />
    </group>
  );
}

function TerrainScene({
  points,
  selectedSiteId,
  autoRotate,
  onUserInteract,
  onHover,
  onSelect,
}: {
  points: PositionedSite[];
  selectedSiteId: string | null;
  autoRotate: boolean;
  onUserInteract: () => void;
  onHover: (p: PositionedSite | null) => void;
  onSelect: (site: AuditSiteRow) => void;
}) {
  return (
    <>
      <color attach="background" args={['#09100C']} />
      <fogExp2 attach="fog" args={['#09100C', 0.048]} />
      <hemisphereLight args={['#8FC7A8', '#0A120D', 0.72]} />
      <directionalLight position={[8, 13, 6]} intensity={1.35} color="#EEF7F1" />
      <directionalLight position={[-8, 5, -7]} intensity={0.42} color="#4D9DE0" />

      <LowPolyMountainMesh points={points} />
      <InstancedForest points={points} />

      {points.map((p) => {
        const isSelected = p.site.site_id === selectedSiteId;
        const isHot = p.color === '#E05A47';

        if (isHot) {
          return (
            <PulsingHotspotPin
              key={p.site.site_id}
              point={p}
              isSelected={isSelected}
              onHover={onHover}
              onSelect={onSelect}
            />
          );
        }

        const isAudit = p.site.selected_for_audit;
        const radius = isSelected ? 0.14 : isAudit ? 0.105 : 0.068;

        return (
          <group key={p.site.site_id} position={[p.x, p.surfaceY, p.z]}>
            {/* Surface base glow ring for audit & selected pins */}
            {(isAudit || isSelected) && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                <ringGeometry args={[radius * 0.9, radius * 1.45, 18]} />
                <meshBasicMaterial
                  color={isSelected ? '#F2F6F3' : p.color}
                  transparent
                  opacity={0.55}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

            {/* Pin stem standing cleanly on terrain surface */}
            <mesh position={[0, p.pinHeight / 2, 0]}>
              <cylinderGeometry args={[0.013, 0.017, p.pinHeight, 6]} />
              <meshStandardMaterial
                color={p.color}
                emissive={p.color}
                emissiveIntensity={isAudit ? 0.35 : 0.15}
                transparent
                opacity={isAudit ? 0.85 : 0.65}
              />
            </mesh>

            {/* Glowing pin head */}
            <mesh
              position={[0, p.pinHeight, 0]}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHover(p);
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
                onHover(null);
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(p.site);
              }}
            >
              <sphereGeometry args={[radius, 12, 12]} />
              <meshStandardMaterial
                color={p.color}
                emissive={p.color}
                emissiveIntensity={isSelected ? 0.9 : isAudit ? 0.55 : 0.25}
                roughness={0.28}
              />
            </mesh>
          </group>
        );
      })}

      <OrbitControls
        enablePan={false}
        autoRotate={autoRotate}
        autoRotateSpeed={0.42}
        onStart={onUserInteract}
        minDistance={6.2}
        maxDistance={15.5}
        maxPolarAngle={Math.PI / 2.25}
        minPolarAngle={Math.PI / 6}
      />
    </>
  );
}

class WebGLErrorBoundary extends Component<
  { onError: (msg: string) => void; children: ReactNode },
  { errorMsg: string | null }
> {
  state = { errorMsg: null as string | null };
  static getDerivedStateFromError(err: Error) {
    return { errorMsg: err?.message || 'Unknown WebGL rendering error.' };
  }
  componentDidCatch(err: Error) {
    this.props.onError(err?.message || 'Unknown WebGL rendering error.');
  }
  render() {
    if (this.state.errorMsg) return null;
    return this.props.children;
  }
}

export function Schematic2DMap({
  points,
  selectedSiteId,
  onHover,
  onSelect,
}: {
  points: PositionedSite[];
  selectedSiteId: string | null;
  onHover: (p: PositionedSite | null) => void;
  onSelect: (site: AuditSiteRow) => void;
}) {
  const regionConfigs: {
    key: Region;
    title: string;
    x0: number;
    cx: number;
    cy: number;
    contourScale: number;
  }[] = [
    { key: 'NORTH', title: 'NORTH', x0: 26, cx: 154, cy: 198, contourScale: 1.0 },
    { key: 'CENTRAL', title: 'CENTRAL', x0: 302, cx: 430, cy: 198, contourScale: 0.96 },
    { key: 'SOUTH', title: 'SOUTH', x0: 578, cx: 706, cy: 198, contourScale: 1.02 },
  ];

  // Smooth organic topographic loop generator centered at (cx, cy) with rx, ry
  const contourPath = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    seed: number
  ) => {
    const pts: string[] = [];
    const steps = 28;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble =
        1 +
        0.09 * Math.sin(a * 3 + seed) +
        0.05 * Math.cos(a * 5 - seed * 0.7);
      const px = cx + Math.cos(a) * rx * wobble;
      const py = cy + Math.sin(a) * ry * wobble;
      pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
    }
    return `${pts.join(' ')} Z`;
  };

  return (
    <svg
      viewBox="0 0 860 368"
      className="h-full w-full bg-[#09100C]"
      role="img"
      aria-label="Schematic regional contour terrain map"
    >
      {regionConfigs.map((reg, idx) => {
        const count = points.filter((p) => p.site.region === reg.key).length;
        return (
          <g key={reg.key}>
            {/* Clean container box keeping region labels separated from contours */}
            <rect
              x={reg.x0}
              y={14}
              width={256}
              height={304}
              rx={14}
              fill="#0D1611"
              stroke="#223129"
              strokeWidth={1}
            />

            {/* Header band strictly above contour area (y = 14..56) */}
            <rect
              x={reg.x0}
              y={14}
              width={256}
              height={40}
              rx={14}
              fill="#111C16"
            />
            <line
              x1={reg.x0}
              y1={54}
              x2={reg.x0 + 256}
              y2={54}
              stroke="#223129"
              strokeWidth={1}
            />
            <text
              x={reg.x0 + 16}
              y={39}
              fill="#E3EBE6"
              fontSize={12}
              fontFamily="Inter, sans-serif"
              fontWeight={600}
            >
              {reg.title} REGION
            </text>
            <text
              x={reg.x0 + 240}
              y={39}
              textAnchor="end"
              fill="#8E9B93"
              fontSize={11}
              fontFamily="JetBrains Mono, monospace"
            >
              {count} sites
            </text>

            {/* 4 nested hypsometric contour rings */}
            {[
              { rx: 108, ry: 112, fill: '#122219', stroke: '#233A2D' },
              { rx: 84, ry: 86, fill: '#172E22', stroke: '#2A4A38' },
              { rx: 58, ry: 60, fill: '#1D3C2C', stroke: '#345D46' },
              { rx: 32, ry: 34, fill: '#254D38', stroke: '#427358' },
            ].map((ring, rIdx) => (
              <path
                key={rIdx}
                d={contourPath(
                  reg.cx,
                  reg.cy,
                  ring.rx * reg.contourScale,
                  ring.ry * reg.contourScale,
                  idx * 1.9 + rIdx * 0.6
                )}
                fill={ring.fill}
                stroke={ring.stroke}
                strokeWidth={1}
                strokeDasharray={rIdx === 0 ? '3 3' : undefined}
              />
            ))}
          </g>
        );
      })}

      {/* Site pins cleanly constrained inside y: 74..332 */}
      {points.map((p) => {
        const isSel = p.site.site_id === selectedSiteId;
        const isHot = p.color === '#E05A47';
        const r = isSel ? 7 : isHot ? 6.5 : p.site.selected_for_audit ? 5 : 3.6;

        return (
          <g
            key={p.site.site_id}
            className="cursor-pointer"
            onMouseEnter={() => onHover(p)}
            onMouseLeave={() => onHover(null)}
            onClick={() => onSelect(p.site)}
          >
            {(isSel || isHot) && (
              <circle
                cx={p.svgX}
                cy={p.svgY}
                r={r + 4.5}
                fill="none"
                stroke={isSel ? '#F2F6F3' : '#E05A47'}
                strokeWidth={1.5}
                strokeOpacity={0.8}
              />
            )}
            <circle
              cx={p.svgX}
              cy={p.svgY}
              r={r}
              fill={p.color}
              fillOpacity={p.site.selected_for_audit || isHot ? 0.96 : 0.72}
              stroke="#09100C"
              strokeWidth={1}
            />
          </g>
        );
      })}
    </svg>
  );
}

export function NilgirisTerrain3D({
  sites,
  selectedSiteId,
  onSelectSite,
  hotspotSiteId,
}: NilgirisTerrainProps) {
  const [mode, setMode] = useState<'3d' | '2d'>('3d');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hovered, setHovered] = useState<PositionedSite | null>(null);

  useEffect(() => {
    try {
      const c = document.createElement('canvas');
      const gl =
        c.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
        c.getContext('webgl', { failIfMajorPerformanceCaveat: false });
      if (!gl) {
        setWebglError(
          '3D WebGL context could not be initialized on this browser/GPU.'
        );
      }
    } catch (err) {
      setWebglError(
        err instanceof Error
          ? `3D WebGL initialization failed: ${err.message}`
          : '3D WebGL initialization failed.'
      );
    }
  }, []);

  const points = useMemo(
    () => layoutSitesByRegion(sites, hotspotSiteId),
    [sites, hotspotSiteId]
  );

  const fallback2D = (
    <Schematic2DMap
      points={points}
      selectedSiteId={selectedSiteId}
      onHover={setHovered}
      onSelect={onSelectSite}
    />
  );

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#24322B] bg-[#09100C]">
      {/* Map Header Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[#24322B] bg-[#111915] px-4 py-2">
        <div className="flex min-w-0 items-baseline gap-2 truncate text-[13px]">
          <span className="shrink-0 font-semibold text-[#F2F6F3]">
            Nilgiris Transect Terrain
          </span>
          <span className="truncate text-[#8E9B93]">
            · Schematic layout (not to scale) · elevation_m &amp; scores are real
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {mode === '3d' && !webglError && !autoRotate && (
            <button
              type="button"
              onClick={() => setAutoRotate(true)}
              className="cursor-pointer rounded-md border border-[#24322B] bg-[#0A0F0C] px-2 py-1 text-[12px] text-[#8E9B93] hover:text-[#F2F6F3]"
            >
              Resume Orbit
            </button>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-[#24322B] bg-[#0A0F0C] p-0.5 text-[13px]">
            <button
              type="button"
              onClick={() => setMode('3d')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                mode === '3d'
                  ? 'bg-[#18231D] text-[#F2F6F3]'
                  : 'text-[#8E9B93] hover:text-[#F2F6F3]'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>3D</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('2d')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                mode === '2d'
                  ? 'bg-[#18231D] text-[#F2F6F3]'
                  : 'text-[#8E9B93] hover:text-[#F2F6F3]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>2D</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Map Area */}
      <div className="relative min-h-[280px] flex-1">
        {mode === '3d' ? (
          webglError ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
              <div className="max-w-md rounded-xl border border-[#E05A47]/50 bg-[#E05A47]/10 p-5">
                <div className="flex items-center justify-center gap-2 text-[14px] font-semibold text-[#F2F6F3]">
                  <AlertTriangle className="h-4 w-4 text-[#E05A47]" />
                  <span>3D Terrain Unavailable</span>
                </div>
                <p className="mt-2 text-[13px] text-[#E6CBC6]">{webglError}</p>
                <button
                  type="button"
                  onClick={() => setMode('2d')}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#24322B] bg-[#18231D] px-3.5 py-1.5 text-[13px] font-medium text-[#F2F6F3] hover:border-[#2EAD78]"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Switch to 2D Contour View</span>
                </button>
              </div>
            </div>
          ) : (
            <WebGLErrorBoundary onError={setWebglError}>
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-[13px] text-[#8E9B93]">
                    Initializing 3D Nilgiris terrain...
                  </div>
                }
              >
                <Canvas
                  camera={{ position: [0.6, 6.2, 9.2], fov: 40 }}
                  dpr={[1, 1.5]}
                  gl={{ antialias: true, powerPreference: 'default' }}
                  onCreated={({ gl }) => {
                    if (!gl.getContext()) {
                      setWebglError(
                        '3D WebGL renderer returned a null context.'
                      );
                    }
                  }}
                >
                  <TerrainScene
                    points={points}
                    selectedSiteId={selectedSiteId}
                    autoRotate={autoRotate}
                    onUserInteract={() => setAutoRotate(false)}
                    onHover={setHovered}
                    onSelect={onSelectSite}
                  />
                </Canvas>
              </Suspense>
            </WebGLErrorBoundary>
          )
        ) : (
          fallback2D
        )}

        {/* Hover Readout Badge (shows site_id, region, elevation_m, score) */}
        {hovered && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-xl border border-[#24322B] bg-[#111915]/95 px-3.5 py-2 text-[13px] shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: hovered.color }}
              />
              <span className="font-mono font-semibold text-[#F2F6F3]">
                {hovered.site.site_id}
              </span>
              <span className="text-[#8E9B93]">{hovered.site.region}</span>
            </div>
            <div className="mt-1 font-mono text-[13px] text-[#C2CCC5]">
              Elev {hovered.site.elevation_m} m · Score{' '}
              {hovered.site.priority_score.toFixed(2)} · {hovered.statusLabel}
            </div>
          </div>
        )}

        {/* Legend Footer (Safe zone, Green = "Not selected") */}
        <div className="pointer-events-none absolute right-3 bottom-2.5 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-[#24322B] bg-[#111915]/92 px-3 py-1.5 text-[13px] text-[#C2CCC5] backdrop-blur-sm">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E05A47]" /> Genuine
            Loss
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E09F3E]" /> Audit
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2EAD78]" /> Not
            selected
          </span>
        </div>
      </div>
    </div>
  );
}
