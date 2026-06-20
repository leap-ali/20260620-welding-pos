import { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useAppStore } from '@/store/useAppStore';
import type { EdgeData, ModelData, SelectedEdge, WeldingPose } from '@/types';
import { createEdgeLine, createHighlightEdge, findNearestEdgeToRay } from '@/utils/geometry';
import { createWeldingTorch, positionTorchAtEdge, getTorchRPY, setTorchRPY } from '@/utils/weldingTorch';

interface SceneProps {
  className?: string;
}

export default function ThreeScene({ className }: SceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animationIdRef = useRef<number>(0);
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());
  
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const edgesGroupRef = useRef<THREE.Group | null>(null);
  const highlightEdgeRef = useRef<THREE.Line | null>(null);
  const torchesGroupRef = useRef<THREE.Group | null>(null);
  const activeTorchRef = useRef<THREE.Group | null>(null);
  
  const isAdjustingRef = useRef(false);
  const isRotatingRef = useRef(false);
  const rotateAxisRef = useRef<'x' | 'y' | 'z' | null>(null);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  
  const edgesDataRef = useRef<EdgeData[]>([]);
  
  const {
    modelData,
    selectedEdge,
    poses,
    activePoseId,
    isAdjusting,
    setSelectedEdge,
    setActivePoseId,
    setIsAdjusting,
    updatePose,
    addPose,
  } = useAppStore();
  
  const initScene = useCallback(() => {
    if (!containerRef.current) return;
    
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 50, 150);
    sceneRef.current = scene;
    
    const camera = new THREE.PerspectiveCamera(
      60,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(10, 10, 10);
    cameraRef.current = camera;
    
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;
    
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 1;
    controls.maxDistance = 200;
    controlsRef.current = controls;
    
    const ambientLight = new THREE.AmbientLight(0x404060, 0.5);
    scene.add(ambientLight);
    
    const mainLight = new THREE.DirectionalLight(0xffffff, 1);
    mainLight.position.set(10, 20, 10);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.near = 0.5;
    mainLight.shadow.camera.far = 100;
    mainLight.shadow.camera.left = -30;
    mainLight.shadow.camera.right = 30;
    mainLight.shadow.camera.top = 30;
    mainLight.shadow.camera.bottom = -30;
    scene.add(mainLight);
    
    const fillLight = new THREE.DirectionalLight(0x6080ff, 0.4);
    fillLight.position.set(-10, 5, -10);
    scene.add(fillLight);
    
    const rimLight = new THREE.DirectionalLight(0xff8060, 0.3);
    rimLight.position.set(0, -5, 15);
    scene.add(rimLight);
    
    const gridHelper = new THREE.GridHelper(50, 50, 0x334155, 0x1e293b);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);
    
    const axesHelper = new THREE.AxesHelper(5);
    scene.add(axesHelper);
    
    const modelGroup = new THREE.Group();
    modelGroup.name = 'modelGroup';
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;
    
    const edgesGroup = new THREE.Group();
    edgesGroup.name = 'edgesGroup';
    scene.add(edgesGroup);
    edgesGroupRef.current = edgesGroup;
    
    const torchesGroup = new THREE.Group();
    torchesGroup.name = 'torchesGroup';
    scene.add(torchesGroup);
    torchesGroupRef.current = torchesGroup;
    
    const animate = () => {
      animationIdRef.current = requestAnimationFrame(animate);
      controls.update();
      
      if (activeTorchRef.current && isAdjustingRef.current) {
        const glow = activeTorchRef.current.getObjectByName('glow');
        if (glow) {
          const scale = 1 + Math.sin(Date.now() * 0.005) * 0.2;
          glow.scale.setScalar(scale);
        }
      }
      
      renderer.render(scene, camera);
    };
    animate();
    
    const handleResize = () => {
      if (!containerRef.current || !camera || !renderer) return;
      camera.aspect = containerRef.current.clientWidth / containerRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationIdRef.current);
      renderer.dispose();
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, []);
  
  const loadModel = useCallback((data: ModelData) => {
    if (!sceneRef.current || !modelGroupRef.current || !edgesGroupRef.current) return;
    
    const modelGroup = modelGroupRef.current;
    const edgesGroup = edgesGroupRef.current;
    
    while (modelGroup.children.length > 0) {
      const child = modelGroup.children[0];
      modelGroup.remove(child);
    }
    while (edgesGroup.children.length > 0) {
      const child = edgesGroup.children[0];
      edgesGroup.remove(child);
    }
    
    edgesDataRef.current = data.edges;
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.faces.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.faces.normals, 3));
    geometry.setIndex(new THREE.Uint32BufferAttribute(data.faces.indices, 1));
    geometry.computeVertexNormals();
    
    const material = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.7,
      roughness: 0.3,
      side: THREE.DoubleSide,
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    modelGroup.add(mesh);
    
    data.edges.forEach((edge) => {
      const line = createEdgeLine(edge);
      edgesGroup.add(line);
    });
    
    if (cameraRef.current && controlsRef.current && data.boundingBox) {
      const { min, max, center } = data.boundingBox;
      const size = Math.max(
        max.x - min.x,
        max.y - min.y,
        max.z - min.z
      );
      
      const distance = size * 2;
      cameraRef.current.position.set(
        center.x + distance,
        center.y + distance * 0.7,
        center.z + distance
      );
      controlsRef.current.target.set(center.x, center.y, center.z);
      controlsRef.current.update();
      
      if (sceneRef.current) {
        const grid = sceneRef.current.getObjectByName('gridHelper');
        if (grid) {
          grid.position.y = min.y - 0.01;
        }
      }
    }
  }, []);
  
  const updateHighlight = useCallback((edge: SelectedEdge | null) => {
    if (!sceneRef.current || !edgesGroupRef.current) return;
    
    if (highlightEdgeRef.current) {
      sceneRef.current.remove(highlightEdgeRef.current);
      highlightEdgeRef.current.geometry.dispose();
      (highlightEdgeRef.current.material as THREE.Material).dispose();
      highlightEdgeRef.current = null;
    }
    
    if (edge) {
      const edgeData = edgesDataRef.current.find((e) => e.index === edge.index);
      if (edgeData) {
        const highlight = createHighlightEdge(edgeData);
        sceneRef.current.add(highlight);
        highlightEdgeRef.current = highlight;
      }
    }
  }, []);
  
  const updateTorches = useCallback((poseList: WeldingPose[], activeId: string | null) => {
    if (!torchesGroupRef.current) return;
    
    const torchesGroup = torchesGroupRef.current;
    
    while (torchesGroup.children.length > 0) {
      const child = torchesGroup.children[0];
      torchesGroup.remove(child);
    }
    
    activeTorchRef.current = null;
    
    poseList.forEach((pose) => {
      const torch = createWeldingTorch();
      torch.name = `torch_${pose.id}`;
      torch.position.set(pose.position.x, pose.position.y, pose.position.z);
      setTorchRPY(torch, pose.rotation);
      torch.userData.poseId = pose.id;
      
      if (pose.id === activeId) {
        activeTorchRef.current = torch;
        torch.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material) {
            const mat = child.material as THREE.MeshStandardMaterial;
            if (mat.emissive) {
              mat.emissiveIntensity = (mat.emissiveIntensity || 0) * 1.5;
            }
          }
        });
      }
      
      torchesGroup.add(torch);
    });
  }, []);
  
  const handleClick = useCallback((event: MouseEvent) => {
    if (!containerRef.current || !cameraRef.current || isAdjustingRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    
    const nearestEdge = findNearestEdgeToRay(
      raycasterRef.current,
      edgesDataRef.current,
      0.8
    );
    
    if (nearestEdge) {
      const selected: SelectedEdge = {
        index: nearestEdge.index,
        startPoint: nearestEdge.startPoint,
        endPoint: nearestEdge.endPoint,
        midPoint: nearestEdge.midPoint,
        direction: nearestEdge.direction,
      };
      setSelectedEdge(selected);
    } else {
      setSelectedEdge(null);
    }
  }, [setSelectedEdge]);
  
  const handleMouseDown = useCallback((event: MouseEvent) => {
    if (!isAdjustingRef.current || !activeTorchRef.current) return;
    if (event.button !== 0) return;
    
    lastMousePosRef.current = { x: event.clientX, y: event.clientY };
    
    if (event.shiftKey) {
      rotateAxisRef.current = 'z';
    } else if (event.ctrlKey || event.metaKey) {
      rotateAxisRef.current = 'x';
    } else {
      rotateAxisRef.current = 'y';
    }
    
    isRotatingRef.current = true;
    
    if (controlsRef.current) {
      controlsRef.current.enabled = false;
    }
  }, []);
  
  const handleMouseMove = useCallback((event: MouseEvent) => {
    if (!isRotatingRef.current || !activeTorchRef.current || !activePoseId) return;
    
    const deltaX = event.clientX - lastMousePosRef.current.x;
    const deltaY = event.clientY - lastMousePosRef.current.y;
    
    const sensitivity = 0.5;
    
    if (rotateAxisRef.current === 'x') {
      const angle = deltaY * sensitivity;
      activeTorchRef.current.rotateX(THREE.MathUtils.degToRad(angle));
    } else if (rotateAxisRef.current === 'y') {
      const angle = deltaX * sensitivity;
      activeTorchRef.current.rotateY(THREE.MathUtils.degToRad(angle));
    } else if (rotateAxisRef.current === 'z') {
      const angle = deltaX * sensitivity;
      activeTorchRef.current.rotateZ(THREE.MathUtils.degToRad(angle));
    }
    
    lastMousePosRef.current = { x: event.clientX, y: event.clientY };
    
    const rpy = getTorchRPY(activeTorchRef.current);
    updatePose(activePoseId, {
      rotation: rpy,
      position: {
        x: activeTorchRef.current.position.x,
        y: activeTorchRef.current.position.y,
        z: activeTorchRef.current.position.z,
      },
    });
  }, [activePoseId, updatePose]);
  
  const handleMouseUp = useCallback(() => {
    isRotatingRef.current = false;
    rotateAxisRef.current = null;
    
    if (controlsRef.current) {
      controlsRef.current.enabled = true;
    }
  }, []);
  
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Enter' && isAdjustingRef.current) {
      event.preventDefault();
      setIsAdjusting(false);
      isAdjustingRef.current = false;
      setActivePoseId(null);
    }
    
    if (event.key === 'Escape') {
      if (isAdjustingRef.current) {
        setIsAdjusting(false);
        isAdjustingRef.current = false;
      }
    }
  }, [setIsAdjusting, setActivePoseId]);
  
  useEffect(() => {
    const cleanup = initScene();
    return cleanup;
  }, [initScene]);
  
  useEffect(() => {
    if (modelData) {
      loadModel(modelData);
    }
  }, [modelData, loadModel]);
  
  useEffect(() => {
    updateHighlight(selectedEdge);
  }, [selectedEdge, updateHighlight]);
  
  useEffect(() => {
    updateTorches(poses, activePoseId);
    isAdjustingRef.current = isAdjusting;
  }, [poses, activePoseId, isAdjusting, updateTorches]);
  
  useEffect(() => {
    if (!containerRef.current) return;
    
    const element = containerRef.current;
    element.addEventListener('click', handleClick);
    element.addEventListener('mousedown', handleMouseDown);
    element.addEventListener('mousemove', handleMouseMove);
    element.addEventListener('mouseup', handleMouseUp);
    element.addEventListener('mouseleave', handleMouseUp);
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      element.removeEventListener('click', handleClick);
      element.removeEventListener('mousedown', handleMouseDown);
      element.removeEventListener('mousemove', handleMouseMove);
      element.removeEventListener('mouseup', handleMouseUp);
      element.removeEventListener('mouseleave', handleMouseUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleClick, handleMouseDown, handleMouseMove, handleMouseUp, handleKeyDown]);
  
  return <div ref={containerRef} className={className} />;
}
