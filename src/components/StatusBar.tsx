import { useAppStore } from '@/store/useAppStore';
import { Info, AlertCircle, Loader2 } from 'lucide-react';

export default function StatusBar() {
  const { isLoading, error, poses, modelData } = useAppStore();
  
  return (
    <div className="h-7 bg-slate-900 border-t border-slate-700 flex items-center justify-between px-4 text-xs">
      <div className="flex items-center gap-4">
        {isLoading && (
          <div className="flex items-center gap-1.5 text-blue-400">
            <Loader2 size={12} className="animate-spin" />
            加载中...
          </div>
        )}
        
        {error && (
          <div className="flex items-center gap-1.5 text-red-400">
            <AlertCircle size={12} />
            {error}
          </div>
        )}
        
        {!isLoading && !error && (
          <div className="flex items-center gap-1.5 text-slate-500">
            <Info size={12} />
            {modelData
              ? '点击边缘选择，添加焊枪姿态'
              : '请导入 STEP 模型开始使用'}
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-4 text-slate-500">
        {modelData && (
          <span>模型: {modelData.name}</span>
        )}
        <span>姿态数: {poses.length}</span>
      </div>
    </div>
  );
}
