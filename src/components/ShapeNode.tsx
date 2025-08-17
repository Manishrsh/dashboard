import React from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Trash2, Settings } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { ShapeNode as ShapeNodeType } from '../types/workflow';

export const ShapeNode: React.FC<NodeProps<ShapeNodeType['data']>> = ({ data, id }) => {
  const { deleteNode, setSelectedNode, setSidebarOpen, getCurrentNodes, canEditDashboard, currentDashboardId } = useWorkflowStore();
  
  const canEdit = currentDashboardId ? canEditDashboard(currentDashboardId) : false;

  const handleNodeClick = () => {
    const nodes = getCurrentNodes();
    const node = nodes.find(n => n.id === id);
    if (node) {
      setSelectedNode(node);
      setSidebarOpen(true);
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canEdit) return;
    deleteNode(id);
  };

  const renderShape = () => {
    const commonProps = {
      width: data.width,
      height: data.height,
      fill: data.backgroundColor,
      stroke: data.borderColor,
      strokeWidth: data.borderWidth,
    };

    switch (data.shape) {
      case 'rectangle':
        return <rect {...commonProps} rx="4" />;
      case 'circle':
        return (
          <ellipse
            cx={data.width / 2}
            cy={data.height / 2}
            rx={data.width / 2}
            ry={data.height / 2}
            {...commonProps}
          />
        );
      case 'diamond':
        return (
          <polygon
            points={`${data.width / 2},0 ${data.width},${data.height / 2} ${data.width / 2},${data.height} 0,${data.height / 2}`}
            {...commonProps}
          />
        );
      case 'triangle':
        return (
          <polygon
            points={`${data.width / 2},0 ${data.width},${data.height} 0,${data.height}`}
            {...commonProps}
          />
        );
      case 'arrow':
        return (
          <polygon
            points={`0,${data.height / 2} ${data.width * 0.7},0 ${data.width * 0.7},${data.height * 0.3} ${data.width},${data.height * 0.3} ${data.width},${data.height * 0.7} ${data.width * 0.7},${data.height * 0.7} ${data.width * 0.7},${data.height}`}
            {...commonProps}
          />
        );
      default:
        return <rect {...commonProps} rx="4" />;
    }
  };

  return (
    <div className="relative group">
      <div
        className="cursor-pointer transition-all duration-200 hover:shadow-lg"
        onClick={handleNodeClick}
      >
        <Handle
          type="target"
          position={Position.Top}
          className="w-2 h-2 bg-gray-400 border-2 border-white opacity-0 group-hover:opacity-100 transition-opacity"
        />
        
        <div className="absolute top-2 right-2 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
          {canEdit && (
            <button
            onClick={(e) => {
              e.stopPropagation();
              handleNodeClick();
            }}
            className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-blue-600 transition-colors bg-white shadow-sm"
          >
            <Settings className="w-3 h-3" />
          </button>
          )}
          {canEdit && (
            <button
            onClick={handleDelete}
            className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-red-600 transition-colors bg-white shadow-sm"
          >
            <Trash2 className="w-3 h-3" />
          </button>
          )}
        </div>

        <svg width={data.width} height={data.height} className="overflow-visible">
          {renderShape()}
          {data.text && (
            <text
              x={data.width / 2}
              y={data.height / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={data.textColor}
              fontSize={data.fontSize}
              fontWeight="500"
              className="pointer-events-none select-none"
            >
              {data.text}
            </text>
          )}
        </svg>

        <Handle
          type="source"
          position={Position.Bottom}
          className="w-2 h-2 bg-gray-400 border-2 border-white opacity-0 group-hover:opacity-100 transition-opacity"
        />
      </div>
    </div>
  );
};