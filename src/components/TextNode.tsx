import React, { useState, useRef, useEffect } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Edit3, Trash2 } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { TextNode as TextNodeType } from '../types/workflow';

export const TextNode: React.FC<NodeProps<TextNodeType['data']>> = ({ data, id }) => {
  const { updateNode, deleteNode, setSelectedNode, setSidebarOpen, getCurrentNodes, canEditDashboard, currentDashboardId } = useWorkflowStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(data.text);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const canEdit = currentDashboardId ? canEditDashboard(currentDashboardId) : false;

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [isEditing]);

  const handleDoubleClick = () => {
    setIsEditing(true);
    setEditText(data.text);
  };

  const handleSave = () => {
    updateNode(id, { text: editText });
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setEditText(data.text);
    }
  };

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

  return (
    <div className="relative group">
      <div
        className="cursor-pointer transition-all duration-200 hover:shadow-lg"
        style={{
          width: `${data.width}px`,
          minWidth: '100px',
          height: `${data.height}px`,
          minHeight: '40px',
          backgroundColor: data.backgroundColor,
          padding: `${data.padding}px`,
          borderRadius: `${data.borderRadius}px`,
          border: '2px solid transparent',
        }}
        onDoubleClick={handleDoubleClick}
        onClick={handleNodeClick}
      >
        <Handle
          type="target"
          position={Position.Top}
          className="w-2 h-2 bg-gray-400 border-2 border-white opacity-0 group-hover:opacity-100 transition-opacity"
        />
        
        <div className="absolute top-2 right-2 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {canEdit && (
            <button
            onClick={(e) => {
              e.stopPropagation();
              handleDoubleClick();
            }}
            className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-blue-600 transition-colors"
          >
            <Edit3 className="w-3 h-3" />
          </button>
          )}
          {canEdit && (
            <button
            onClick={handleDelete}
            className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-red-600 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
          </button>
          )}
        </div>

        {isEditing ? (
          <textarea
            ref={textareaRef}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className="w-full h-full resize-none border-none outline-none bg-transparent"
            style={{
              fontSize: `${data.fontSize}px`,
              fontWeight: data.fontWeight,
              color: data.color,
              textAlign: data.textAlign,
            }}
          />
        ) : (
          <div
            className="w-full h-full overflow-hidden"
            style={{
              fontSize: `${data.fontSize}px`,
              fontWeight: data.fontWeight,
              color: data.color,
              textAlign: data.textAlign,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {data.text || 'Double-click to edit text'}
          </div>
        )}

        <Handle
          type="source"
          position={Position.Bottom}
          className="w-2 h-2 bg-gray-400 border-2 border-white opacity-0 group-hover:opacity-100 transition-opacity"
        />
      </div>
    </div>
  );
};