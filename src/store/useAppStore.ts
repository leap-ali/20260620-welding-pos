import { create } from 'zustand';
import type { WeldingPose, SelectedEdge, ModelData } from '@/types';
import { exportPosesToJSON } from '@/utils/jsonExporter';

interface AppState {
  modelData: ModelData | null;
  selectedEdge: SelectedEdge | null;
  poses: WeldingPose[];
  activePoseId: string | null;
  isAdjusting: boolean;
  isLoading: boolean;
  error: string | null;
  
  setModelData: (data: ModelData | null) => void;
  setSelectedEdge: (edge: SelectedEdge | null) => void;
  addPose: (pose: WeldingPose) => void;
  updatePose: (id: string, pose: Partial<WeldingPose>) => void;
  removePose: (id: string) => void;
  setActivePoseId: (id: string | null) => void;
  setIsAdjusting: (adjusting: boolean) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearAll: () => void;
  exportPoses: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  modelData: null,
  selectedEdge: null,
  poses: [],
  activePoseId: null,
  isAdjusting: false,
  isLoading: false,
  error: null,
  
  setModelData: (data) => set({ modelData: data, selectedEdge: null }),
  
  setSelectedEdge: (edge) => set({ selectedEdge: edge }),
  
  addPose: (pose) =>
    set((state) => ({
      poses: [...state.poses, pose],
      activePoseId: pose.id,
      isAdjusting: true,
    })),
  
  updatePose: (id, updates) =>
    set((state) => ({
      poses: state.poses.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    })),
  
  removePose: (id) =>
    set((state) => ({
      poses: state.poses.filter((p) => p.id !== id),
      activePoseId: state.activePoseId === id ? null : state.activePoseId,
    })),
  
  setActivePoseId: (id) => set({ activePoseId: id }),
  
  setIsAdjusting: (adjusting) => set({ isAdjusting: adjusting }),
  
  setIsLoading: (loading) => set({ isLoading: loading }),
  
  setError: (error) => set({ error }),
  
  clearAll: () =>
    set({
      modelData: null,
      selectedEdge: null,
      poses: [],
      activePoseId: null,
      isAdjusting: false,
    }),
  
  exportPoses: () => {
    const { poses, modelData } = get();
    if (poses.length === 0) {
      return;
    }
    exportPosesToJSON(poses, modelData?.name || 'welding_poses');
  },
}));
