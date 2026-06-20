import { useAppStore } from '@/store/useAppStore';
import RPEDisplay from './RPEDisplay';
import PoseList from './PoseList';
import { Plus, Layers, MousePointer2 } from 'lucide-react';
import { computeRotationFromEdgeDirection, quaternionToRPY } from '@/utils/rpyCalculator';

export default function SidePanel() {
  const {
    modelData,
    selectedEdge,
    poses,
    activePoseId,
    isAdjusting,
    addPose,
    removePose,
    setActivePoseId,
    setIsAdjusting,
    updatePose,
  } = useAppStore();
  
  const activePose = poses.find((p) => p.id === activePoseId);
  
  const handleAddPose = () => {
    if (!selectedEdge) return;
    
    const poseId = `pose-${Date.now()}`;
    const poseIndex = poses.length + 1;
    
    const quaternion = computeRotationFromEdgeDirection(selectedEdge.direction, {
      x: 0,
      y: 0,
      z: -1,
    });
    
    const rpy = quaternionToRPY(quaternion);
    
    const offsetDistance = 2;
    const up = { x: 0, y: 0, z: 1 };
    const direction = selectedEdge.direction;
    const normal = {
      x: direction.y * up.z - direction.z * up.y,
      y: direction.z * up.x - direction.x * up.z,
      z: direction.x * up.y - direction.y * up.x,
    };
    
    const len = Math.sqrt(normal.x ** 2 + normal.y ** 2 + normal.z ** 2);
    if (len > 0) {
      normal.x /= len;
      normal.y /= len;
      normal.z /= len;
    }
    
    const position = {
      x: selectedEdge.midPoint.x + normal.x * offsetDistance,
      y: selectedEdge.midPoint.y + normal.y * offsetDistance,
      z: selectedEdge.midPoint.z + normal.z * offsetDistance,
    };
    
    addPose({
      id: poseId,
      name: `姿态 ${poseIndex}`,
      edgeIndex: selectedEdge.index,
      position,
      rotation: rpy,
      createdAt: Date.now(),
    });
  };
  
  const handleSelectPose = (id: string) => {
    setActivePoseId(id);
    setIsAdjusting(false);
  };
  
  const handleEditPose = (id: string) => {
    setActivePoseId(id);
    setIsAdjusting(true);
  };
  
  const handleRemovePose = (id: string) => {
    removePose(id);
  };
  
  const displayRPY = activePose ? activePose.rotation : null;
  
  return (
    <div className="w-80 bg-slate-900 border-l border-slate-700 flex flex-col h-full overflow-hidden">
      <div className="p-4 flex-shrink-0">
        <h2 className="text-white font-semibold text-base mb-4">参数面板</h2>
        
        <div className="bg-slate-800 rounded-lg p-3 border border-slate-700 mb-4">
          <div className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-2">
            <Layers size={14} />
            模型信息
          </div>
          {modelData ? (
            <div className="text-xs text-slate-400 space-y-1">
              <div className="flex justify-between">
                <span>名称</span>
                <span className="text-slate-300 truncate ml-2 max-w-32" title={modelData.name}>
                  {modelData.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span>边数</span>
                <span className="text-slate-300">{modelData.edges.length}</span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              请导入 STEP 模型
            </div>
          )}
        </div>
        
        <div className="bg-slate-800 rounded-lg p-3 border border-slate-700 mb-4">
          <div className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-2">
            <MousePointer2 size={14} />
            选中边
          </div>
          {selectedEdge ? (
            <>
              <div className="text-xs text-slate-400 space-y-1 mb-3">
                <div className="flex justify-between">
                  <span>索引</span>
                  <span className="text-amber-400">#{selectedEdge.index}</span>
                </div>
                <div className="flex justify-between">
                  <span>中点</span>
                  <span className="text-slate-300 font-mono text-[10px]">
                    ({selectedEdge.midPoint.x.toFixed(1)},{' '}
                    {selectedEdge.midPoint.y.toFixed(1)},{' '}
                    {selectedEdge.midPoint.z.toFixed(1)})
                  </span>
                </div>
              </div>
              <button
                onClick={handleAddPose}
                className="w-full flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded transition-colors"
              >
                <Plus size={16} />
                添加焊枪姿态
              </button>
            </>
          ) : (
            <div className="text-xs text-slate-500">
              点击模型边缘进行选择
            </div>
          )}
        </div>
        
        <RPEDisplay rpy={displayRPY} isAdjusting={isAdjusting} />
      </div>
      
      <div className="flex-1 overflow-hidden px-4 pb-4">
        <PoseList
          poses={poses}
          activePoseId={activePoseId}
          onSelectPose={handleSelectPose}
          onRemovePose={handleRemovePose}
          onEditPose={handleEditPose}
        />
      </div>
    </div>
  );
}
