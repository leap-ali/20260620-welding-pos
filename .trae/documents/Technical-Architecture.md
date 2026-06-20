## 1. 架构设计

本项目为纯前端单页应用，采用 React + TypeScript + Vite 构建，使用 opencascade.js 处理 STEP 模型解析与几何计算，Three.js 负责 3D 渲染。

```mermaid
graph TD
    UI["React UI 层<br/>(组件/状态管理)"] --> Store["Zustand 状态管理"]
    UI --> ThreeLayer["Three.js 渲染层"]
    ThreeLayer --> OCCT["OCCT 几何引擎<br/>(opencascade.js)"]
    OCCT --> STEP["STEP 文件解析"]
    OCCT --> GeomCalc["几何计算<br/>(边选择/姿态变换)"]
    ThreeLayer --> Scene["3D 场景管理"]
    ThreeLayer --> Interaction["交互控制<br/>(轨道控制/拾取)"]
    Store --> Export["JSON 导出模块"]
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript + Vite
- **样式方案**：Tailwind CSS 3
- **状态管理**：Zustand
- **3D 渲染**：Three.js
- **几何引擎**：opencascade.js (OCCT WebAssembly 版本)
- **图标库**：lucide-react
- **初始化工具**：vite-init react-ts 模板

## 3. 目录结构

```
src/
├── components/
│   ├── Toolbar.tsx          # 顶部工具栏
│   ├── SidePanel.tsx        # 右侧参数面板
│   ├── StatusBar.tsx        # 底部状态栏
│   ├── PoseList.tsx         # 姿态列表
│   └── RPEDisplay.tsx       # RPY数值显示
├── hooks/
│   ├── useOCCT.ts           # OCCT初始化钩子
│   ├── useThreeScene.ts     # Three.js场景钩子
│   └── useWeldingPose.ts    # 焊枪姿态管理钩子
├── store/
│   └── useAppStore.ts       # Zustand全局状态
├── utils/
│   ├── stepLoader.ts        # STEP文件加载
│   ├── geometry.ts          # 几何计算工具
│   ├── rpyCalculator.ts     # RPY角度计算
│   └── jsonExporter.ts      # JSON导出工具
├── types/
│   └── index.ts             # TypeScript类型定义
├── App.tsx
└── main.tsx
```

## 4. 核心数据模型

### 4.1 焊枪姿态数据结构

```typescript
interface WeldingPose {
  id: string;
  name: string;
  edgeIndex: number;
  position: { x: number; y: number; z: number };
  rotation: {
    roll: number;
    pitch: number;
    yaw: number;
  };
  createdAt: number;
}

interface SelectedEdge {
  index: number;
  startPoint: { x: number; y: number; z: number };
  endPoint: { x: number; y: number; z: number };
  midPoint: { x: number; y: number; z: number };
}

interface AppState {
  stepModel: any | null;
  selectedEdge: SelectedEdge | null;
  poses: WeldingPose[];
  activePoseId: string | null;
  isAdjusting: boolean;
}
```

### 4.2 导出 JSON 格式

```json
{
  "exportTime": "2024-01-01T00:00:00.000Z",
  "modelName": "workpiece.step",
  "poses": [
    {
      "id": "pose-1",
      "name": "姿态 1",
      "position": { "x": 10.5, "y": 20.3, "z": 5.0 },
      "rotation": { "roll": 45.0, "pitch": 30.0, "yaw": 60.0 }
    }
  ]
}
```

## 5. 关键技术实现

### 5.1 STEP 模型加载
- 使用 opencascade.js 的 STEPControl_Reader 解析 STEP 文件
- 将 OCCT 的 TopoDS_Shape 转换为 Three.js 的 BufferGeometry
- 支持面、边、顶点的不同显示模式

### 5.2 边选择交互
- 使用 Three.js Raycaster 进行拾取检测
- 点击时计算射线与所有边的最近距离
- 距离小于阈值时选中该边并高亮显示

### 5.3 焊枪姿态调整
- 焊枪模型使用 Three.js 内置几何体组合构建
- 基于选中边的中点和方向初始定位焊枪
- 通过鼠标拖拽控制绕三个轴的旋转
- 实时计算 RPY 角度值

### 5.4 RPY 角度计算
- 将旋转矩阵分解为 Roll (绕X轴)、Pitch (绕Y轴)、Yaw (绕Z轴)
- 使用 Tait-Bryan 角约定，角度单位为度
- 数值实时更新显示在侧边面板
