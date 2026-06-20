import { useEffect } from 'react';
import Toolbar from '@/components/Toolbar';
import SidePanel from '@/components/SidePanel';
import StatusBar from '@/components/StatusBar';
import ThreeScene from '@/components/ThreeScene';
import { initOCCTEngine } from '@/utils/stepLoader';
import { useAppStore } from '@/store/useAppStore';

export default function Home() {
  const { setIsLoading, setError } = useAppStore();
  
  useEffect(() => {
    const preloadOCCT = async () => {
      try {
        setIsLoading(true);
        await initOCCTEngine();
      } catch (err) {
        console.error('Failed to initialize OCCT:', err);
        setError('OCCT 引擎初始化失败');
      } finally {
        setIsLoading(false);
      }
    };
    
    preloadOCCT();
  }, [setIsLoading, setError]);
  
  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 overflow-hidden">
      <Toolbar />
      
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 relative">
          <ThreeScene className="w-full h-full" />
          
          <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur-sm rounded-lg p-3 border border-slate-700 text-xs text-slate-400">
            <div className="font-medium text-slate-300 mb-2">操作说明</div>
            <div className="space-y-1">
              <div>🖱️ 左键拖拽: 旋转视角</div>
              <div>🖱️ 右键拖拽: 平移视角</div>
              <div>🖱️ 滚轮: 缩放</div>
              <div>👆 点击边缘: 选择边</div>
            </div>
          </div>
        </div>
        
        <SidePanel />
      </div>
      
      <StatusBar />
    </div>
  );
}
