import React, { useState } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Settings, Play, Trash2, AlertTriangle, Info, X } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { APINode } from '../types/workflow';

const methodColors = {
  GET: 'bg-green-100 text-green-800 border-green-200',
  POST: 'bg-blue-100 text-blue-800 border-blue-200',
  PUT: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  DELETE: 'bg-red-100 text-red-800 border-red-200',
  PATCH: 'bg-purple-100 text-purple-800 border-purple-200'
};

export const CustomNode: React.FC<NodeProps<APINode['data']>> = ({ data, id }) => {
  const { setSelectedNode, setSidebarOpen, deleteNode, getCurrentNodes, canEditDashboard, currentDashboardId } = useWorkflowStore();
  const [showInfoPopup, setShowInfoPopup] = useState(false);
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  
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

  const hasErrors = data.details.manualErrors.length > 0;
  const hasInfo = data.details.description || data.details.notes;

  return (
    <div className="relative">
      <div 
        className="bg-white rounded-lg border-2 border-gray-200 shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer group min-w-[300px]"
        onMouseEnter={() => {
          if (hasInfo) setShowInfoPopup(true);
        }}
        onMouseLeave={() => {
          setShowInfoPopup(false);
          setShowErrorPopup(false);
        }}
      >
        <Handle
          type="target"
          position={Position.Top}
          className="w-3 h-3 bg-blue-500 border-2 border-white"
        />
        
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <span className={`px-2 py-1 rounded-md text-xs font-semibold border ${methodColors[data.method]}`}>
                {data.method}
              </span>
              <div className="flex items-center space-x-1">
                {hasErrors && (
                  <button
                    onMouseEnter={() => setShowErrorPopup(true)}
                    onMouseLeave={() => setShowErrorPopup(false)}
                    className="p-1"
                  >
                    <AlertTriangle className="w-4 h-4 text-orange-500 hover:text-orange-600 transition-colors" />
                  </button>
                )}
                {hasInfo && (
                  <Info className="w-4 h-4 text-blue-500" />
                )}
              </div>
            </div>
            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {canEdit && (
                <button
                onClick={handleNodeClick}
                className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-blue-600 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
              )}
              {canEdit && (
                <button
                onClick={handleDelete}
                className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-red-600 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              )}
            </div>
          </div>
          
          <h3 className="font-semibold text-gray-800 mb-2 truncate">{data.name}</h3>
          <p className="text-sm text-gray-600 truncate mb-3">{data.endpoint}</p>
          
          {data.details.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {data.details.tags.slice(0, 3).map((tag, index) => (
                <span key={index} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                  {tag}
                </span>
              ))}
              {data.details.tags.length > 3 && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                  +{data.details.tags.length - 3}
                </span>
              )}
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-500">
              {Object.keys(data.headers).length} headers
            </div>
            <button className="flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-800 transition-colors">
              <Play className="w-3 h-3" />
              <span>Test</span>
            </button>
          </div>
        </div>
        
        <Handle
          type="source"
          position={Position.Bottom}
          className="w-3 h-3 bg-blue-500 border-2 border-white"
        />
      </div>

      {/* Info Popup */}
      {showInfoPopup && hasInfo && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-xl z-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-gray-800">Node Information</h4>
            <button
              onClick={() => setShowInfoPopup(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          
          {data.details.description && (
            <div className="mb-3">
              <h5 className="text-sm font-medium text-gray-700 mb-1">Description</h5>
              <p className="text-sm text-gray-600">{data.details.description}</p>
            </div>
          )}
          
          {data.details.notes && (
            <div className="mb-3">
              <h5 className="text-sm font-medium text-gray-700 mb-1">Notes</h5>
              <p className="text-sm text-gray-600">{data.details.notes}</p>
            </div>
          )}
          
          {data.details.expectedResponse && (
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-1">Expected Response</h5>
              <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                {data.details.expectedResponse}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Error Popup */}
      {showErrorPopup && hasErrors && (
        <div className="absolute top-full left-0 mt-2 w-96 bg-white border border-gray-200 rounded-lg shadow-xl z-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-gray-800 flex items-center">
              <AlertTriangle className="w-4 h-4 text-orange-500 mr-2" />
              Known Errors
            </h4>
            <button
              onClick={() => setShowErrorPopup(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {data.details.manualErrors.map((error, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-red-600">
                    {error.statusCode} - {error.errorMessage}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2">{error.description}</p>
                {error.solution && (
                  <div className="bg-green-50 border border-green-200 rounded p-2">
                    <p className="text-sm text-green-800">
                      <strong>Solution:</strong> {error.solution}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};