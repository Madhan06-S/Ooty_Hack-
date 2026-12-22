import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { ModelBenchmarkRow } from '../data/modelBenchmark';

interface ModelLandscape3DProps {
  leaderboard: ModelBenchmarkRow[];
}

interface HoveredModel {
  row: ModelBenchmarkRow;
  x: number;
  y: number;
}

export function ModelLandscape3D({ leaderboard }: ModelLandscape3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hovered, setHovered] = useState<HoveredModel | null>(null);
  const [webglError, setWebglError] = useState(false);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  const handleReset = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(10, 7.5, 11.5);
      controlsRef.current.target.set(0, 1.5, 0);
      controlsRef.current.update();
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 360;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(10, 7.5, 11.5);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.55;
    controls.minDistance = 6;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.target.set(0, 1.5, 0);
    controls.update();
    controlsRef.current = controls;

    // Soft studio lighting
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.25));
    const key = new THREE.DirectionalLight(0xfff7ed, 1.35);
    key.position.set(12, 18, 10);
    key.castShadow = true;
    scene.add(key);

    // Subtle platform grid
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.8, 0.25, 48),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 })
    );
    floor.position.y = -0.13;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(12, 12, 0xcbd5e1, 0xe2e8f0);
    grid.position.y = 0.01;
    scene.add(grid);

    // 3D Model Bars arranged in a clean arc
    const barMeshes: THREE.Mesh[] = [];
    const orbMeshes: THREE.Mesh[] = [];
    const rowMap = new Map<THREE.Object3D, ModelBenchmarkRow>();

    const count = leaderboard.length;
    const minAcc = 0.82;
    const maxAcc = 0.92;

    leaderboard.forEach((row, idx) => {
      const t = count > 1 ? idx / (count - 1) : 0.5;
      const angle = (t - 0.5) * Math.PI * 0.95;
      const radius = 4.6;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius - 2.2;

      const norm = THREE.MathUtils.clamp(
        (row.accuracy - minAcc) / (maxAcc - minAcc),
        0.12,
        1
      );
      const barH = 0.7 + norm * 3.8;

      const colorHex =
        idx === 0
          ? 0x059669
          : idx < 3
          ? 0x0284c7
          : idx === count - 1
          ? 0x94a3b8
          : 0x10b981;

      const geo = new THREE.CylinderGeometry(0.42, 0.48, barH, 24);
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.32,
        metalness: 0.12,
      });
      const bar = new THREE.Mesh(geo, mat);
      bar.position.set(x, barH / 2, z);
      bar.castShadow = true;
      bar.receiveShadow = true;
      scene.add(bar);
      barMeshes.push(bar);
      rowMap.set(bar, row);

      // Glowing AUROC crown orb
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 20, 20),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: idx === 0 ? 0.5 : 0.2,
          roughness: 0.2,
        })
      );
      orb.position.set(x, barH + 0.42, z);
      orb.userData.baseY = barH + 0.42;
      scene.add(orb);
      orbMeshes.push(orb);
      rowMap.set(orb, row);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([...barMeshes, ...orbMeshes]);
      if (hits.length > 0) {
        const matched = rowMap.get(hits[0].object);
        if (matched) {
          renderer.domElement.style.cursor = 'pointer';
          setHovered({
            row: matched,
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
          return;
        }
      }
      renderer.domElement.style.cursor = 'grab';
      setHovered(null);
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      controls.update();

      orbMeshes.forEach((orb, i) => {
        orb.position.y =
          (orb.userData.baseY as number) + Math.sin(t * 2 + i * 0.6) * 0.08;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      renderer.dispose();
    };
  }, [leaderboard]);

  if (webglError) {
    return null;
  }

  return (
    <div className="relative mb-6 w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-gradient-to-b from-[#F8FAFC] to-[#EEF2F6] shadow-xs">
      <div className="pointer-events-none absolute top-4 left-4 z-10 rounded-xl border border-[#E2E8F0] bg-white/90 px-3.5 py-2 backdrop-blur-md">
        <div className="text-xs font-semibold text-[#0F172A]">
          3D Model Accuracy Landscape
        </div>
        <div className="text-[11px] text-[#64748B]">
          Drag to orbit · Hover any bar for metrics
        </div>
      </div>

      <div className="absolute top-4 right-4 z-10 flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white/90 p-1 shadow-xs backdrop-blur-md">
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
        >
          {autoRotate ? (
            <Pause className="h-3.5 w-3.5 text-[#059669]" />
          ) : (
            <Play className="h-3.5 w-3.5 text-[#059669]" />
          )}
          <span>{autoRotate ? 'Pause' : 'Orbit'}</span>
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex cursor-pointer rounded-full p-1 text-[#475569] hover:bg-[#F1F5F9]"
          title="Reset camera"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      <div ref={containerRef} className="h-[320px] w-full sm:h-[360px]" />

      {hovered && (
        <div
          style={{
            left: Math.min(hovered.x + 14, 580),
            top: Math.max(hovered.y - 12, 16),
          }}
          className="pointer-events-none absolute z-20 rounded-xl border border-[#E2E8F0] bg-white/95 px-3.5 py-2.5 text-xs shadow-md backdrop-blur-md"
        >
          <div className="font-semibold text-[#0F172A]">{hovered.row.model}</div>
          <div className="mt-1 font-mono text-[11px] text-[#059669]">
            Accuracy {(hovered.row.accuracy * 100).toFixed(2)}% · AUROC{' '}
            {hovered.row.auroc.toFixed(4)}
          </div>
          <div className="font-mono text-[11px] text-[#64748B]">
            F1 {hovered.row.macro_f1.toFixed(4)} · Brier{' '}
            {hovered.row.brier.toFixed(4)}
          </div>
        </div>
      )}
    </div>
  );
}
