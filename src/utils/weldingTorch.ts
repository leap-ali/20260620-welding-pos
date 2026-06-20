import * as THREE from 'three';
import type { Vector3, RPY } from '@/types';
import { rpyToQuaternion, quaternionToRPY } from './rpyCalculator';

export function createWeldingTorch(): THREE.Group {
  const torchGroup = new THREE.Group();
  torchGroup.name = 'weldingTorch';
  
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x2d3748,
    metalness: 0.8,
    roughness: 0.3,
  });
  
  const nozzleMaterial = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.9,
    roughness: 0.2,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.3,
  });
  
  const tipMaterial = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.5,
    metalness: 0.5,
    roughness: 0.5,
  });
  
  const handleMaterial = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    metalness: 0.3,
    roughness: 0.7,
  });
  
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.12, 0.8, 16),
    handleMaterial
  );
  handle.position.set(0, 0.4, 0);
  handle.rotation.x = Math.PI / 2;
  torchGroup.add(handle);
  
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.15, 1.2, 16),
    bodyMaterial
  );
  body.position.set(0, 0, -0.6);
  body.rotation.x = Math.PI / 2;
  torchGroup.add(body);
  
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.1, 0.3, 16),
    bodyMaterial
  );
  neck.position.set(0, 0, -1.35);
  neck.rotation.x = Math.PI / 2;
  torchGroup.add(neck);
  
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.06, 0.2, 16),
    nozzleMaterial
  );
  nozzle.position.set(0, 0, -1.6);
  nozzle.rotation.x = Math.PI / 2;
  torchGroup.add(nozzle);
  
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.02, 0.1, 8),
    tipMaterial
  );
  tip.position.set(0, 0, -1.75);
  tip.rotation.x = Math.PI;
  torchGroup.add(tip);
  
  const glowGeometry = new THREE.SphereGeometry(0.06, 16, 16);
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.6,
  });
  const glow = new THREE.Mesh(glowGeometry, glowMaterial);
  glow.position.set(0, 0, -1.8);
  glow.name = 'glow';
  torchGroup.add(glow);
  
  const directionArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(0, 0, -1.8),
    0.3,
    0x3b82f6,
    0.1,
    0.08
  );
  directionArrow.name = 'directionArrow';
  torchGroup.add(directionArrow);
  
  const pivotPoint = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  pivotPoint.name = 'pivotPoint';
  torchGroup.add(pivotPoint);
  
  return torchGroup;
}

export function positionTorchAtEdge(
  torch: THREE.Group,
  edgeMidPoint: Vector3,
  edgeDirection: Vector3,
  normalOffset: number = 0.5
): void {
  torch.position.set(edgeMidPoint.x, edgeMidPoint.y, edgeMidPoint.z);
  
  const defaultDir = new THREE.Vector3(0, 0, -1);
  const edgeDir = new THREE.Vector3(
    edgeDirection.x,
    edgeDirection.y,
    edgeDirection.z
  ).normalize();
  
  const quaternion = new THREE.Quaternion();
  quaternion.setFromUnitVectors(defaultDir, edgeDir);
  torch.quaternion.copy(quaternion);
  
  const up = new THREE.Vector3(0, 0, 1);
  if (Math.abs(edgeDir.dot(up)) > 0.9) {
    up.set(0, 1, 0);
  }
  
  const normal = new THREE.Vector3().crossVectors(edgeDir, up).normalize();
  normal.multiplyScalar(normalOffset);
  torch.position.add(normal);
}

export function getTorchRPY(torch: THREE.Group): RPY {
  return quaternionToRPY(torch.quaternion);
}

export function setTorchRPY(torch: THREE.Group, rpy: RPY): void {
  const q = rpyToQuaternion(rpy);
  torch.quaternion.copy(q);
}

export function rotateTorchAroundAxis(
  torch: THREE.Group,
  axis: 'x' | 'y' | 'z',
  angleDeg: number
): void {
  const angleRad = THREE.MathUtils.degToRad(angleDeg);
  const axisVec = new THREE.Vector3(
    axis === 'x' ? 1 : 0,
    axis === 'y' ? 1 : 0,
    axis === 'z' ? 1 : 0
  );
  torch.rotateOnAxis(axisVec, angleRad);
}
