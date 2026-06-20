import * as THREE from 'three';
import type { RPY, Vector3 } from '@/types';

export function quaternionToRPY(q: THREE.Quaternion): RPY {
  const euler = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  
  return {
    roll: THREE.MathUtils.radToDeg(euler.x),
    pitch: THREE.MathUtils.radToDeg(euler.y),
    yaw: THREE.MathUtils.radToDeg(euler.z),
  };
}

export function rpyToQuaternion(rpy: RPY): THREE.Quaternion {
  const euler = new THREE.Euler(
    THREE.MathUtils.degToRad(rpy.roll),
    THREE.MathUtils.degToRad(rpy.pitch),
    THREE.MathUtils.degToRad(rpy.yaw),
    'XYZ'
  );
  return new THREE.Quaternion().setFromEuler(euler);
}

export function matrixToRPY(matrix: THREE.Matrix4): RPY {
  const quaternion = new THREE.Quaternion();
  matrix.decompose(new THREE.Vector3(), quaternion, new THREE.Vector3());
  return quaternionToRPY(quaternion);
}

export function computeRotationFromEdgeDirection(
  direction: Vector3,
  normal: Vector3 = { x: 0, y: 0, z: 1 }
): THREE.Quaternion {
  const dirVec = new THREE.Vector3(direction.x, direction.y, direction.z).normalize();
  const defaultDir = new THREE.Vector3(normal.x, normal.y, normal.z).normalize();
  
  const quaternion = new THREE.Quaternion();
  quaternion.setFromUnitVectors(defaultDir, dirVec);
  
  return quaternion;
}

export function normalizeAngle(angle: number): number {
  while (angle > 180) angle -= 360;
  while (angle < -180) angle += 360;
  return angle;
}

export function formatAngle(angle: number, decimals: number = 2): string {
  return normalizeAngle(angle).toFixed(decimals) + '°';
}
