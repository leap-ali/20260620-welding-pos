export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface RPY {
  roll: number;
  pitch: number;
  yaw: number;
}

export interface SelectedEdge {
  index: number;
  startPoint: Vector3;
  endPoint: Vector3;
  midPoint: Vector3;
  direction: Vector3;
}

export interface WeldingPose {
  id: string;
  name: string;
  edgeIndex: number;
  position: Vector3;
  rotation: RPY;
  createdAt: number;
}

export interface EdgeData {
  index: number;
  vertices: Float32Array;
  startPoint: Vector3;
  endPoint: Vector3;
  midPoint: Vector3;
  direction: Vector3;
  length: number;
}

export interface ModelData {
  name: string;
  faces: {
    positions: Float32Array;
    normals: Float32Array;
    indices: Uint32Array;
  };
  edges: EdgeData[];
  boundingBox: {
    min: Vector3;
    max: Vector3;
    center: Vector3;
  };
}

export interface ExportPoseData {
  id: string;
  name: string;
  position: Vector3;
  rotation: RPY;
}

export interface ExportData {
  exportTime: string;
  modelName: string;
  poses: ExportPoseData[];
}
