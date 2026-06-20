import type { ModelData, EdgeData, Vector3 } from '@/types';
import createOCCT from '@/lib/opencascade.js';

let occtInstance: any = null;
let initPromise: Promise<any> | null = null;

export async function initOCCTEngine(): Promise<any> {
  if (occtInstance) {
    return occtInstance;
  }
  if (initPromise) {
    return initPromise;
  }
  
  initPromise = new Promise((resolve, reject) => {
    try {
      console.log('[OCCT] createOCCT type:', typeof createOCCT);
      console.log('[OCCT] createOCCT:', createOCCT);
      
      const Module: any = {
        locateFile(path: string) {
          console.log('[OCCT] locateFile called for:', path);
          if (path.endsWith('.wasm')) {
            return '/opencascade.wasm';
          }
          return path;
        },
        onRuntimeInitialized() {
          console.log('[OCCT] Runtime initialized');
        },
      };
      
      let result: any;
      try {
        result = createOCCT(Module);
        console.log('[OCCT] createOCCT called, result type:', typeof result);
      } catch (e) {
        console.log('[OCCT] createOCCT() failed, trying new:', e);
        try {
          const createOCCTAny = createOCCT as any;
          result = new createOCCTAny(Module);
          console.log('[OCCT] new createOCCT() succeeded, result type:', typeof result);
        } catch (e2) {
          console.error('[OCCT] new createOCCT() also failed:', e2);
          throw e2;
        }
      }
      
      if (result && typeof result.then === 'function') {
        result.then((module: any) => {
          console.log('[OCCT] Initialization complete');
          occtInstance = module;
          resolve(module);
        }).catch((err: any) => {
          console.error('[OCCT] Initialization error:', err);
          reject(err);
        });
      } else {
        console.log('[OCCT] Result is not a promise, using directly');
        occtInstance = result;
        resolve(result);
      }
    } catch (err) {
      console.error('[OCCT] Fatal error during init:', err);
      reject(err);
    }
  });
  
  return initPromise;
}

export function getOCCT(): any {
  if (!occtInstance) {
    throw new Error('OCCT not initialized. Call initOCCTEngine() first.');
  }
  return occtInstance;
}

export async function loadSTEPFile(file: File): Promise<ModelData> {
  const occt = await initOCCTEngine();
  
  const arrayBuffer = await file.arrayBuffer();
  const uint8Array = new Uint8Array(arrayBuffer);
  
  const tempFileName = '/temp_' + Date.now() + '.step';
  occt.FS.writeFile(tempFileName, uint8Array);
  
  try {
    const reader = new occt.STEPControl_Reader();
    const status = reader.ReadFile(tempFileName);
    
    if (status !== occt.IFSelect_RetDone) {
      throw new Error('Failed to read STEP file');
    }
    
    reader.TransferRoots();
    const shape = reader.OneShape();
    
    if (shape.IsNull()) {
      throw new Error('No shape found in STEP file');
    }
    
    const modelData = extractModelData(occt, shape, file.name);
    return modelData;
  } finally {
    try {
      occt.FS.unlink(tempFileName);
    } catch (e) {
      // ignore cleanup errors
    }
  }
}

function extractModelData(occt: any, shape: any, name: string): ModelData {
  const faces = extractFaces(occt, shape);
  const edges = extractEdges(occt, shape);
  const boundingBox = computeBoundingBox(occt, shape);
  
  return {
    name,
    faces,
    edges,
    boundingBox,
  };
}

function extractFaces(occt: any, shape: any): {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
} {
  const meshingParams = new occt.BRepMesh_IncrementalMesh(shape, 0.1, false, 0.5, false);
  
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  
  let vertexOffset = 0;
  
  const faceExplorer = new occt.TopExp_Explorer(shape, occt.TopAbs_FACE);
  
  for (; faceExplorer.More(); faceExplorer.Next()) {
    const face = occt.TopoDS.Face(faceExplorer.Current());
    
    const isReversed = face.Orientation() === occt.TopAbs_REVERSED;
    
    const polyTriangulation = occt.BRep_Tool.Triangulation(face, 0);
    
    if (polyTriangulation.IsNull()) {
      continue;
    }
    
    const triangulation = polyTriangulation.get();
    const nodes = triangulation.Nodes();
    const triangles = triangulation.Triangles();
    const hasNormals = triangulation.HasNormals();
    
    const numNodes = nodes.Length();
    
    for (let i = 1; i <= numNodes; i++) {
      const node = nodes.Value(i);
      const p = node.ChangeCoord();
      positions.push(p.X(), p.Y(), p.Z());
      
      if (hasNormals) {
        const normal = triangulation.Normal(i);
        const nx = normal.X();
        const ny = normal.Y();
        const nz = normal.Z();
        if (isReversed) {
          normals.push(-nx, -ny, -nz);
        } else {
          normals.push(nx, ny, nz);
        }
      }
    }
    
    const numTriangles = triangles.Length();
    
    for (let i = 1; i <= numTriangles; i++) {
      const tri = triangles.Value(i);
      const n1 = tri.Value(1);
      const n2 = tri.Value(2);
      const n3 = tri.Value(3);
      
      if (isReversed) {
        indices.push(
          vertexOffset + n3 - 1,
          vertexOffset + n2 - 1,
          vertexOffset + n1 - 1
        );
      } else {
        indices.push(
          vertexOffset + n1 - 1,
          vertexOffset + n2 - 1,
          vertexOffset + n3 - 1
        );
      }
    }
    
    vertexOffset += numNodes;
  }
  
  if (normals.length === 0 && positions.length > 0) {
    const numVertices = positions.length / 3;
    for (let i = 0; i < numVertices; i++) {
      normals.push(0, 0, 1);
    }
  }
  
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint32Array(indices),
  };
}

function extractEdges(occt: any, shape: any): EdgeData[] {
  const edges: EdgeData[] = [];
  
  const edgeExplorer = new occt.TopExp_Explorer(shape, occt.TopAbs_EDGE);
  
  let index = 0;
  
  for (; edgeExplorer.More(); edgeExplorer.Next()) {
    const edge = occt.TopoDS.Edge(edgeExplorer.Current());
    
    const adaptorCurve = new occt.BRepAdaptor_Curve(edge);
    const firstParam = adaptorCurve.FirstParameter();
    const lastParam = adaptorCurve.LastParameter();
    
    const numSamples = 30;
    const vertices: number[] = [];
    
    for (let i = 0; i <= numSamples; i++) {
      const param = firstParam + (lastParam - firstParam) * (i / numSamples);
      const point = adaptorCurve.Value(param);
      const p = point.ChangeCoord();
      vertices.push(p.X(), p.Y(), p.Z());
    }
    
    const startPoint: Vector3 = {
      x: vertices[0],
      y: vertices[1],
      z: vertices[2],
    };
    
    const endPoint: Vector3 = {
      x: vertices[vertices.length - 3],
      y: vertices[vertices.length - 2],
      z: vertices[vertices.length - 1],
    };
    
    const midIndex = Math.floor(numSamples / 2) * 3;
    const midPoint: Vector3 = {
      x: vertices[midIndex],
      y: vertices[midIndex + 1],
      z: vertices[midIndex + 2],
    };
    
    const direction: Vector3 = {
      x: endPoint.x - startPoint.x,
      y: endPoint.y - startPoint.y,
      z: endPoint.z - startPoint.z,
    };
    
    const length = Math.sqrt(
      direction.x ** 2 + direction.y ** 2 + direction.z ** 2
    );
    
    if (length > 0.001) {
      direction.x /= length;
      direction.y /= length;
      direction.z /= length;
    }
    
    edges.push({
      index,
      vertices: new Float32Array(vertices),
      startPoint,
      endPoint,
      midPoint,
      direction,
      length,
    });
    
    index++;
  }
  
  return edges;
}

function computeBoundingBox(occt: any, shape: any): {
  min: Vector3;
  max: Vector3;
  center: Vector3;
} {
  const bbox = new occt.Bnd_Box();
  occt.BRepBndLib.Add(shape, bbox, false);
  
  let minX = 0, minY = 0, minZ = 0;
  let maxX = 0, maxY = 0, maxZ = 0;
  
  try {
    const cornerMin = bbox.CornerMin();
    const cornerMax = bbox.CornerMax();
    minX = cornerMin.X();
    minY = cornerMin.Y();
    minZ = cornerMin.Z();
    maxX = cornerMax.X();
    maxY = cornerMax.Y();
    maxZ = cornerMax.Z();
  } catch (e) {
    console.warn('Failed to compute bounding box', e);
  }
  
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
    center: {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      z: (minZ + maxZ) / 2,
    },
  };
}
