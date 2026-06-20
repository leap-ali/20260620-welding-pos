import { formatAngle } from '@/utils/rpyCalculator';
import type { RPY } from '@/types';
import { RotateCw, GripHorizontal } from 'lucide-react';

interface RPEDisplayProps {
  rpy: RPY | null;
  isAdjusting?: boolean;
}

export default function RPEDisplay({ rpy, isAdjusting = false }: RPEDisplayProps) {
  if (!rpy) {
    return (
      <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
        <h3 className="text-slate-400 text-sm font-medium mb-3 flex items-center gap-2">
          <RotateCw size={14} />
          RPY 姿态角
        </h3>
        <div className="text-slate-500 text-sm text-center py-4">
          未选择姿态
        </div>
      </div>
    );
  }
  
  return (
    <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
      <h3 className="text-slate-300 text-sm font-medium mb-3 flex items-center gap-2">
        <RotateCw size={14} className="text-blue-400" />
        RPY 姿态角
        {isAdjusting && (
          <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded ml-auto">
            调整中
          </span>
        )}
      </h3>
      
      <div className="space-y-2">
        <div className="flex items-center justify-between bg-slate-900/50 rounded px-3 py-2">
          <span className="text-slate-400 text-sm">Roll (X)</span>
          <span className="font-mono text-emerald-400 text-sm">
            {formatAngle(rpy.roll)}
          </span>
        </div>
        <div className="flex items-center justify-between bg-slate-900/50 rounded px-3 py-2">
          <span className="text-slate-400 text-sm">Pitch (Y)</span>
          <span className="font-mono text-blue-400 text-sm">
            {formatAngle(rpy.pitch)}
          </span>
        </div>
        <div className="flex items-center justify-between bg-slate-900/50 rounded px-3 py-2">
          <span className="text-slate-400 text-sm">Yaw (Z)</span>
          <span className="font-mono text-purple-400 text-sm">
            {formatAngle(rpy.yaw)}
          </span>
        </div>
      </div>
      
      {isAdjusting && (
        <div className="mt-3 pt-3 border-t border-slate-700">
          <p className="text-xs text-slate-500">
            <span className="text-slate-400">操作提示：</span>
            <br />
            拖拽鼠标 = 绕 Y 轴旋转
            <br />
            Ctrl + 拖拽 = 绕 X 轴旋转
            <br />
            Shift + 拖拽 = 绕 Z 轴旋转
            <br />
            <span className="text-emerald-400">按 Enter 确认固定</span>
          </p>
        </div>
      )}
    </div>
  );
}
