import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { AuditSiteRow } from '../types/data';

interface CanopyScene3DProps {
  sites: AuditSiteRow[];
  onSelectSite?: (site: AuditSiteRow) => void;
  heightClass?: string;
}

interface HoveredSiteInfo {
  site: AuditSiteRow;
  x: number;
  y: number;
}

export function CanopyScene3D({
  sites,
  onSelectSite,
  heightClass = 'h-[430px] sm:h-[500px]',
}: CanopyScene3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hovered, setHovered] = useState<HoveredSiteInfo | null>(null);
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
      cameraRef.current.position.set(13, 8.5, 14);
      controlsRef.current.target.set(0, 0.3, 0);
      controlsRef.current.update();
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 480;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xeaf2f5, 0.022);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 160);
    camera.position.set(13, 8.5, 14);
    cameraRef.current = camera;

    // Real Three.js OrbitControls with smooth damping
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.45;
    controls.minDistance = 8.5;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI / 2.18;
    controls.minPolarAngle = 0.32;
    controls.target.set(0, 0.3, 0);
    controls.update();
    controlsRef.current = controls;

    // Soft Balanced Lighting
    const hemiLight = new THREE.HemisphereLight(0xf8fbff, 0x5f7d68, 1.3);
    hemiLight.position.set(0, 30, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.5);
    sunLight.position.set(16, 24, 14);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 65;
    const s = 18;
    sunLight.shadow.camera.left = -s;
    sunLight.shadow.camera.right = s;
    sunLight.shadow.camera.top = s;
    sunLight.shadow.camera.bottom = -s;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xbfd8ec, 0.5);
    fillLight.position.set(-14, 10, -12);
    scene.add(fillLight);

    // Smooth Nilgiris Valley Terrain
    const getTerrainHeight = (x: number, z: number) => {
      const dist = Math.sqrt(x * x + z * z);
      const valley = Math.pow(THREE.MathUtils.clamp(dist / 13.5, 0, 1.45), 1.85) * 2.2;
      const ridge1 = Math.sin(x * 0.24) * Math.cos(z * 0.22) * 1.35;
      const ridge2 = Math.sin((x - z) * 0.35) * 0.6;
      const micro = Math.cos(x * 0.7 + z * 0.55) * 0.16;
      return valley + ridge1 + ridge2 + micro - 1.3;
    };

    const terrainGeo = new THREE.PlaneGeometry(36, 36, 92, 92);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    const colors: number[] = [];
    const shoreColor = new THREE.Color('#9EB0A1');
    const forestColor = new THREE.Color('#2F6F52');
    const meadowColor = new THREE.Color('#6BA073');
    const ridgeColor = new THREE.Color('#B4C9B8');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      if (y < -0.5) {
        tmp.copy(shoreColor);
      } else if (y < 0.85) {
        tmp.lerpColors(forestColor, meadowColor, (y + 0.5) / 1.35);
      } else {
        tmp.lerpColors(
          meadowColor,
          ridgeColor,
          THREE.MathUtils.clamp((y - 0.85) / 3.4, 0, 1)
        );
      }
      colors.push(tmp.r, tmp.g, tmp.b);
    }
    terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrain = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Serene Valley Water
    const waterGeo = new THREE.PlaneGeometry(32, 32, 16, 16);
    waterGeo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(
      waterGeo,
      new THREE.MeshStandardMaterial({
        color: 0x6ba6ba,
        roughness: 0.14,
        metalness: 0.35,
        transparent: true,
        opacity: 0.8,
      })
    );
    water.position.y = -0.62;
    water.receiveShadow = true;
    scene.add(water);

    // Softly Swaying Multi-Tier Trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4332, roughness: 0.95 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x1e5c42, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x2b7555, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x3d8b64, roughness: 0.85 }),
    ];
    const trunkGeo = new THREE.CylinderGeometry(0.04, 0.07, 0.55, 6);
    const cone1Geo = new THREE.ConeGeometry(0.36, 0.78, 8);
    const cone2Geo = new THREE.ConeGeometry(0.24, 0.62, 8);

    const treeMeshes: THREE.Group[] = [];
    for (let i = 0; i < 105; i++) {
      const angle = i * 2.39996;
      const r = 3.2 + Math.sqrt(i / 105) * 11.4;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = getTerrainHeight(x, z);
      if (y < -0.4) continue;

      const tree = new THREE.Group();
      const mat = leafMats[i % leafMats.length];

      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.27;
      trunk.castShadow = true;
      tree.add(trunk);

      const lower = new THREE.Mesh(cone1Geo, mat);
      lower.position.y = 0.72;
      lower.castShadow = true;
      tree.add(lower);

      const upper = new THREE.Mesh(cone2Geo, mat);
      upper.position.y = 1.1;
      upper.castShadow = true;
      tree.add(upper);

      tree.position.set(x, y - 0.06, z);
      tree.scale.setScalar(0.7 + ((i * 29) % 10) * 0.055);
      tree.userData.phase = i * 0.63;
      scene.add(tree);
      treeMeshes.push(tree);
    }

    // Gentle Floating Mist Particles
    const particleCount = 120;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 28;
      pPositions[i * 3 + 1] = 1.5 + Math.random() * 6.5;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.14,
        transparent: true,
        opacity: 0.55,
      })
    );
    scene.add(particles);

    // Interactive Audit Site Pins
    const displaySites = sites.slice(0, 14);
    const beaconMeshes: THREE.Mesh[] = [];
    const pulseRings: THREE.Mesh[] = [];
    const siteMap = new Map<THREE.Object3D, AuditSiteRow>();

    displaySites.forEach((site, idx) => {
      const angle = (idx / Math.max(displaySites.length, 1)) * Math.PI * 2 + 0.35;
      const dist = 3.2 + (idx % 3) * 2.3;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const y = Math.max(getTerrainHeight(x, z), -0.58);

      const isCritical = idx === 0;
      const isSelected = site.rank <= 10 && !isCritical;
      const colorHex = isCritical ? 0xe11d48 : isSelected ? 0xd97706 : 0x059669;
      const pinH = isCritical ? 2.15 : isSelected ? 1.55 : 1.2;

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, pinH, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
      );
      stem.position.set(x, y + pinH / 2, z);
      scene.add(stem);

      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(isCritical ? 0.28 : 0.2, 24, 24),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: isCritical ? 0.55 : 0.25,
          roughness: 0.2,
          metalness: 0.2,
        })
      );
      orb.position.set(x, y + pinH + 0.1, z);
      orb.castShadow = true;
      scene.add(orb);
      beaconMeshes.push(orb);
      siteMap.set(orb, site);

      const ringGeo = new THREE.RingGeometry(0.24, 0.33, 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.5,
          side: THREE.DoubleSide,
        })
      );
      ring.position.set(x, y + 0.07, z);
      scene.add(ring);
      pulseRings.push(ring);
    });

    // Raycast Hover & Click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(beaconMeshes);
      if (hits.length > 0) {
        const matched = siteMap.get(hits[0].object);
        if (matched) {
          renderer.domElement.style.cursor = 'pointer';
          setHovered({
            site: matched,
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
          return;
        }
      }
      renderer.domElement.style.cursor = 'grab';
      setHovered(null);
    };

    const onClick = () => {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(beaconMeshes);
      if (hits.length > 0 && onSelectSite) {
        const matched = siteMap.get(hits[0].object);
        if (matched) onSelectSite(matched);
      }
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('click', onClick);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(() => onResize());
    ro.observe(container);
    // Sync once after flex layout settles
    requestAnimationFrame(onResize);

    // Gentle Continuous Animation Loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      controls.update();

      // Subtle tree sway
      treeMeshes.forEach((tree) => {
        const p = tree.userData.phase as number;
        tree.rotation.z = Math.sin(t * 0.9 + p) * 0.025;
      });

      // Gentle water shimmer
      water.position.y = -0.62 + Math.sin(t * 1.1) * 0.02;

      // Drifting mist particles
      particles.rotation.y = t * 0.015;

      // Smooth beacon bob & pulse rings
      beaconMeshes.forEach((orb, idx) => {
        const baseY = orb.userData.baseY ?? orb.position.y;
        orb.userData.baseY = baseY;
        orb.position.y = baseY + Math.sin(t * 1.8 + idx * 0.7) * 0.05;
      });

      pulseRings.forEach((ring, idx) => {
        const p = (t * 0.55 + idx * 0.35) % 1;
        const sc = 1 + p * 0.95;
        ring.scale.set(sc, sc, 1);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.5;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('click', onClick);
      controls.dispose();
      renderer.dispose();
    };
  }, [sites, onSelectSite]);

  if (webglError) {
    return (
      <div
        className={`flex ${heightClass} w-full items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F1F5F9] text-sm text-[#475569]`}
      >
        3D preview is unavailable in this browser.
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-gradient-to-b from-[#DCEEF5] via-[#EAF4F2] to-[#E3F0E6] shadow-sm">
      <div ref={containerRef} className={`${heightClass} w-full`} />

      {/* Clean Minimal Controls */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white/90 p-1 shadow-sm backdrop-blur-md">
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F1F5F9]"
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
          className="inline-flex cursor-pointer items-center gap-1 rounded-full p-1.5 text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          title="Reset camera"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Hover Tooltip */}
      {hovered && (
        <div
          style={{
            left: Math.min(hovered.x + 14, 620),
            top: Math.max(hovered.y - 12, 16),
          }}
          className="pointer-events-none absolute z-20 rounded-xl border border-[#E2E8F0] bg-white/95 px-3.5 py-2 text-xs shadow-md backdrop-blur-md"
        >
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-[#0F172A]">
              {hovered.site.site_id}
            </span>
            <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-medium text-[#059669]">
              #{hovered.site.rank} · {hovered.site.region}
            </span>
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#475569]">
            Priority {hovered.site.priority_score.toFixed(2)} · Cost{' '}
            {hovered.site.audit_cost}
          </div>
        </div>
      )}
    </div>
  );
}
