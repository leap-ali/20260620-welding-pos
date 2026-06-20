import { useRef } from 'react';
import { Upload, Download, RotateCcw, Trash2, Settings } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { loadSTEPFile, initOCCTEngine } from '@/utils/stepLoader';

export default function Toolbar() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { modelData, poses, setModelData, setIsLoading, setError, exportPoses, clearAll } = useAppStore();
  
  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.step') && !fileName.endsWith('.stp')) {
      setError('请选择 STEP 格式的文件 (.step 或 .stp)');
      return;
    }
    
    try {
      setIsLoading(true);
      setError(null);
      
      await initOCCTEngine();
      
      const modelData = await loadSTEPFile(file);
      setModelData(modelData);
    } catch (err) {
      console.error('Failed to load STEP file:', err);
      setError(err instanceof Error ? err.message : '加载 STEP 文件失败');
    } finally {
      setIsLoading(false);
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleResetView = () => {
    // 重置视图由 ThreeScene 内部处理，这里可以通过事件或 store 触发
    window.dispatchEvent(new CustomEvent('resetView'));
  };
  
  const handleClearAll = () => {
    if (confirm('确定要清空所有数据吗？')) {
      clearAll();
    }
  };
  
  return (
    <div className="h-14 bg-slate-900 border-b border-slate-700 flex items-center justify-between px-4">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center">
          <span className="text-white font-bold text-sm">焊</span>
        </div>
        <h1 className="text-white font-semibold text-lg">焊接姿态调试器</h1>
      </div>
      
      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".step,.stp"
          onChange={handleFileSelect}
          className="hidden"
        />
        
        <button
          onClick={handleImportClick}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors text-sm font-medium"
        >
          <Upload size={16} />
          导入 STEP
        </button>
        
        <button
          onClick={handleResetView}
          className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded transition-colors text-sm"
          title="重置视图"
        >
          <RotateCcw size={16} />
        </button>
        
        <button
          onClick={handleClearAll}
          disabled={!modelData && poses.length === 0}
          className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-red-600 text-slate-200 hover:text-white rounded transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          title="清空所有"
        >
          <Trash2 size={16} />
        </button>
        
        <div className="w-px h-6 bg-slate-600 mx-1" />
        
        <button
          onClick={exportPoses}
          disabled={poses.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={16} />
          导出 JSON
          {poses.length > 0 && (
            <span className="bg-emerald-700 px-1.5 py-0.5 rounded text-xs">
              {poses.length}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
