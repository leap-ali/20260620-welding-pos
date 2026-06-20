import * as THREE from 'three';
import type { EdgeData, Vector3 } from '@/types';

export function createEdgesGeometry(edges: EdgeData[]): THREE.BufferGeometry {
  const positions: number[] = [];
  
  edges.forEach((edge) => {
    for (let i = 0; i < edge.vertices.length; i += 3) {
      positions.push(edge.vertices[i], edge.vertices[i + 1], edge.vertices[i + 2]);
    }
  });
  
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  
  return geometry;
}

export function createEdgeLine(edge: EdgeData): THREE.Line {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(edge.vertices, 3));
  
  const material = new THREE.LineBasicMaterial({
    color: 0x64748b,
    linewidth: 1,
  });
  
  const line = new THREE.Line(geometry, material);
  line.userData.edgeIndex = edge.index;
  line.userData.edgeData = edge;
  
  return line;
}

export function createHighlightEdge(edge: EdgeData): THREE.Line {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(edge.vertices, 3));
  
  const material = new THREE.LineBasicMaterial({
    color: 0xf59e0b,
    linewidth: 3,
  });
  
  const line = new THREE.Line(geometry, material);
  line.userData.edgeIndex = edge.index;
  line.userData.edgeData = edge;
  
  return line;
}

export function distancePointToLineSegment(
  point: Vector3,
  lineStart: Vector3,
  lineEnd: Vector3
): number {
  const p = new THREE.Vector3(point.x, point.y, point.z);
  const a = new THREE.Vector3(lineStart.x, lineStart.y, lineStart.z);
  const b = new THREE.Vector3(lineEnd.x, lineEnd.y, lineEnd.z);
  
  const ab = new THREE.Vector3().subVectors(b, a);
  const ap = new THREE.Vector3().subVectors(p, a);
  
  const abSq = ab.dot(ab);
  if (abSq === 0) return ap.length();
  
  let t = ap.dot(ab) / abSq;
  t = Math.max(0, Math.min(1, t));
  
  const projection = new THREE.Vector3().addVectors(
    a,
    ab.multiplyScalar(t)
  );
  
  return p.distanceTo(projection);
}

export function findNearestEdgeToRay(
  raycaster: THREE.Raycaster,
  edges: EdgeData[],
  threshold: number = 0.5
): EdgeData | null {
  let nearestEdge: EdgeData | null = null;
  let nearestDistance = Infinity;
  
  const ray = raycaster.ray;
  
  edges.forEach((edge) => {
    const numPoints = edge.vertices.length / 3;
    for (let i = 0; i < numPoints - 1; i++) {
      const i3 = i * 3;
      const p1 = new THREE.Vector3(
        edge.vertices[i3],
        edge.vertices[i3 + 1],
        edge.vertices[i3 + 2]
      );
      const p2 = new THREE.Vector3(
        edge.vertices[i3 + 3],
        edge.vertices[i3 + 4],
        edge.vertices[i3 + 5]
      );
      
      const distance = ray.distanceSqToSegment?.(p1, p2) || 
        rayDistanceToSegment(ray, p1, p2);
      
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestEdge = edge;
      }
    }
  });
  
  if (nearestEdge && Math.sqrt(nearestDistance) <= threshold) {
    return nearestEdge;
  }
  
  return null;
}

function rayDistanceToSegment(
  ray: THREE.Ray,
  v0: THREE.Vector3,
  v1: THREE.Vector3
): number {
  const dir = new THREE.Vector3().subVectors(v1, v0);
  const diff = new THREE.Vector3().subVectors(ray.origin, v0);
  
  const a01 = -ray.direction.dot(dir);
  const a00 = ray.direction.dot(ray.direction);
  const a11 = dir.dot(dir);
  const b0 = diff.dot(ray.direction);
  const b1 = -diff.dot(dir);
  const c = diff.lengthSq();
  const det = a00 * a11 - a01 * a01;
  
  let s0: number, s1: number;
  let sqrDistance: number;
  
  if (det > 0) {
    s1 = (a01 * b0 - a00 * b1) / det;
    s1 = Math.max(0, Math.min(1, s1));
    s0 = -(a01 * s1 + b0) / a00;
    s0 = Math.max(0, s0);
  } else {
    s1 = -b1 / a11;
    if (s1 < 0) {
      s1 = 0;
      s0 = Math.max(0, -b0 / a00);
    } else if (s1 > 1) {
      s1 = 1;
      s0 = Math.max(0, -(a01 + b0) / a00);
    } else {
      s0 = 0;
    }
  }
  
  if (s0 > 0) {
    sqrDistance = c + s0 * (a00 * s0 + 2 * b0) + s1 * (a01 * s1 + 2 * b1);
  } else {
    sqrDistance = c + s1 * (a11 * s1 + 2 * b1);
  }
  
  return Math.max(0, sqrDistance);
}

export function computeEdgeNormalFromFaces(): Vector3 {
  return { x: 0, y: 0, z: 1 };
}
