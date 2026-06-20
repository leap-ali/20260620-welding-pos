import type { WeldingPose, ExportData, ExportPoseData } from '@/types';

export function exportPosesToJSON(poses: WeldingPose[], modelName: string): void {
  const exportPoses: ExportPoseData[] = poses.map((pose) => ({
    id: pose.id,
    name: pose.name,
    position: { ...pose.position },
    rotation: { ...pose.rotation },
  }));

  const data: ExportData = {
    exportTime: new Date().toISOString(),
    modelName,
    poses: exportPoses,
  };

  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  const baseName = modelName.replace(/\.[^/.]+$/, '');
  link.download = `${baseName}_welding_poses.json`;
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
}
