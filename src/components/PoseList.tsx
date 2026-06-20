import { Trash2, Edit3, Eye, EyeOff } from 'lucide-react';
import type { WeldingPose } from '@/types';
import { formatAngle } from '@/utils/rpyCalculator';

interface PoseListProps {
  poses: WeldingPose[];
  activePoseId: string | null;
  onSelectPose: (id: string) => void;
  onRemovePose: (id: string) => void;
  onEditPose: (id: string) => void;
}

export default function PoseList({
  poses,
  activePoseId,
  onSelectPose,
  onRemovePose,
  onEditPose,
}: PoseListProps) {
  if (poses.length === 0) {
    return (
      <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
        <h3 className="text-slate-300 text-sm font-medium mb-3">
          焊枪姿态列表
        </h3>
        <div className="text-slate-500 text-sm text-center py-6">
          暂无姿态
          <br />
          <span className="text-xs">选择边后点击"添加焊枪姿态"</span>
        </div>
      </div>
    );
  }
  
  return (
    <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
      <h3 className="text-slate-300 text-sm font-medium mb-3 flex items-center justify-between">
        焊枪姿态列表
        <span className="text-xs bg-slate-700 px-2 py-0.5 rounded">
          {poses.length} 个
        </span>
      </h3>
      
      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
        {poses.map((pose, index) => (
          <div
            key={pose.id}
            className={`p-3 rounded border transition-colors cursor-pointer ${
              pose.id === activePoseId
                ? 'bg-blue-900/30 border-blue-500'
                : 'bg-slate-900/50 border-slate-700 hover:border-slate-600'
            }`}
            onClick={() => onSelectPose(pose.id)}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-200">
                {pose.name}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditPose(pose.id);
                  }}
                  className="p-1 text-slate-400 hover:text-blue-400 hover:bg-slate-700 rounded transition-colors"
                  title="编辑姿态"
                >
                  <Edit3 size={14} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemovePose(pose.id);
                  }}
                  className="p-1 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded transition-colors"
                  title="删除姿态"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-500">R</span>
                <span className="ml-1 font-mono text-emerald-400">
                  {formatAngle(pose.rotation.roll)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">P</span>
                <span className="ml-1 font-mono text-blue-400">
                  {formatAngle(pose.rotation.pitch)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Y</span>
                <span className="ml-1 font-mono text-purple-400">
                  {formatAngle(pose.rotation.yaw)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
