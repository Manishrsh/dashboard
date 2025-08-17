import React, { useCallback, useEffect, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  ConnectionMode,
  Node,
} from '@xyflow/react';
import { Plus, Type, Square, ChevronDown, FileText } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { CustomNode } from './CustomNode';
import { TextNode } from './TextNode';
import { ShapeNode } from './ShapeNode';
import { NodeSidebar } from './NodeSidebar';
import { DashboardManager } from './DashboardManager';
import { SearchAndFilter, FilterOptions } from './SearchAndFilter';
import { NodeTemplates } from './NodeTemplates';
import { KeyboardShortcuts } from './KeyboardShortcuts';
import { ExportImport } from './ExportImport';
import { PDFExport } from './PDFExport';
import { FlowExecutor } from './FlowExecutor';
import { BackendDocumentation } from './BackendDocumentation';
import '@xyflow/react/dist/style.css';

const nodeTypes = {
  apiNode: CustomNode,
  textNode: TextNode,
  shapeNode: ShapeNode,
};

export const WorkflowBuilder: React.FC = () => {
  const { 
    getCurrentNodes, 
    getCurrentEdges, 
    getCurrentDashboard,
    loadSharedDashboardFromUrl,
    canEditDashboard,
    currentDashboardId,
    addNode, 
    addTextNode,
    addShapeNode,
    setNodes, 
    setEdges 
  } = useWorkflowStore();
  
  const currentDashboard = getCurrentDashboard();
  const nodes = getCurrentNodes();
  const edges = getCurrentEdges();
  const canEdit = currentDashboardId ? canEditDashboard(currentDashboardId) : false;
  
  const [reactFlowNodes, setReactFlowNodes, onNodesChange] = useNodesState(nodes);
  const [reactFlowEdges, setReactFlowEdges, onEdgesChange] = useEdgesState(edges);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [filteredNodes, setFilteredNodes] = useState(nodes);
  const [filters, setFilters] = useState<FilterOptions>({
    searchTerm: '',
    method: '',
    tags: [],
    dateRange: '',
    creator: ''
  });
  const [showBackendDocs, setShowBackendDocs] = useState(false);

  // Load shared dashboard from URL on component mount
  useEffect(() => {
    loadSharedDashboardFromUrl();
  }, [loadSharedDashboardFromUrl]);

  // Sync with store when dashboard changes
  useEffect(() => {
    setReactFlowNodes(nodes);
    setReactFlowEdges(edges);
    applyFilters(nodes, filters);
  }, [nodes, edges, setReactFlowNodes, setReactFlowEdges]);

  const applyFilters = (nodesToFilter: any[], currentFilters: FilterOptions) => {
    let filtered = [...nodesToFilter];

    // Search term filter
    if (currentFilters.searchTerm) {
      const searchLower = currentFilters.searchTerm.toLowerCase();
      filtered = filtered.filter(node => {
        if (node.type === 'apiNode') {
          return (
            node.data.name.toLowerCase().includes(searchLower) ||
            node.data.endpoint.toLowerCase().includes(searchLower) ||
            node.data.details?.description?.toLowerCase().includes(searchLower) ||
            node.data.details?.notes?.toLowerCase().includes(searchLower)
          );
        } else if (node.type === 'textNode') {
          return node.data.text.toLowerCase().includes(searchLower);
        }
        return true;
      });
    }

    // Method filter
    if (currentFilters.method) {
      filtered = filtered.filter(node => 
        node.type !== 'apiNode' || node.data.method === currentFilters.method
      );
    }

    // Tags filter
    if (currentFilters.tags.length > 0) {
      filtered = filtered.filter(node => {
        if (node.type === 'apiNode' && node.data.details?.tags) {
          return currentFilters.tags.some(tag => node.data.details.tags.includes(tag));
        }
        return node.type !== 'apiNode';
      });
    }

    setFilteredNodes(filtered);
    setReactFlowNodes(filtered);
  };

  const handleFilterChange = (newFilters: FilterOptions) => {
    setFilters(newFilters);
    applyFilters(nodes, newFilters);
  };

  const onConnect = useCallback(
    (params: Connection) => {
      const newEdge = {
        ...params,
        id: `edge-${Date.now()}`,
        animated: true,
      };
      const updatedEdges = addEdge(newEdge, reactFlowEdges);
      setReactFlowEdges(updatedEdges);
      setEdges(updatedEdges);
    },
    [reactFlowEdges, setReactFlowEdges, setEdges]
  );

  const onNodesChangeHandler = useCallback(
    (changes: any[]) => {
      onNodesChange(changes);
      
      // Update store with the latest nodes after position changes
      const updatedNodes = changes.reduce((acc, change) => {
        if (change.type === 'position' && change.dragging === false) {
          return acc.map((node: Node) =>
            node.id === change.id
              ? { ...node, position: change.position }
              : node
          );
        }
        return acc;
      }, reactFlowNodes);
      
      if (updatedNodes !== reactFlowNodes) {
        setNodes(updatedNodes);
      }
    },
    [onNodesChange, reactFlowNodes, setNodes]
  );

  const handleAddNode = (nodeType: 'apiNode' | 'textNode' | 'shapeNode' = 'apiNode') => {
    if (!canEdit) return;
    
    const centerPosition = {
      x: Math.random() * 400 + 100,
      y: Math.random() * 300 + 100,
    };
    
    switch (nodeType) {
      case 'textNode':
        addTextNode(centerPosition);
        break;
      case 'shapeNode':
        addShapeNode(centerPosition);
        break;
      default:
        addNode(centerPosition);
        break;
    }
    
    setShowAddMenu(false);
  };

  const addMenuItems = [
    { type: 'apiNode' as const, label: 'API Node', icon: Plus },
    { type: 'textNode' as const, label: 'Text Node', icon: Type },
    { type: 'shapeNode' as const, label: 'Shape Node', icon: Square },
  ];

  useEffect(() => {
    const handleClickOutside = () => setShowAddMenu(false);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  if (!currentDashboard) {
    return (
      <div className="h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-800 mb-2">No Dashboard Selected</h2>
          <p className="text-gray-600">Please select or create a dashboard to continue.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-50 relative flex flex-col">
      {/* Dashboard Manager */}
      <DashboardManager />

      {/* Search and Filter */}
      <SearchAndFilter onFilterChange={handleFilterChange} />

      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">API Workflow Builder</h1>
            <p className="text-gray-600">
              {currentDashboard.name} - {filteredNodes.length} of {nodes.length} nodes
            </p>
            {!canEdit && (
              <div className="flex items-center space-x-2 mt-2">
                <div className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                  {currentDashboard.shareId ? 'Shared Dashboard (View Only)' : 'View Only Mode'}
                </div>
                <p className="text-sm text-gray-500">
                  {currentDashboard.shareId 
                    ? 'This is a shared dashboard - you can view but cannot make changes'
                    : 'You can view this dashboard but cannot make changes'
                  }
                </p>
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-3">
            <NodeTemplates />
            <KeyboardShortcuts />
            <ExportImport />
            <PDFExport />
            
            {canEdit && (
              <>
            <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowAddMenu(!showAddMenu);
              }}
              className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Node</span>
              <ChevronDown className="w-4 h-4" />
            </button>
            
            {showAddMenu && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-xl z-50">
                <div className="py-2">
                  {addMenuItems.map((item) => {
                    const IconComponent = item.icon;
                    return (
                      <button
                        key={item.type}
                        onClick={() => handleAddNode(item.type)}
                        className="w-full flex items-center space-x-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <IconComponent className="w-4 h-4 text-gray-500" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                
                <div className="border-t border-gray-200 py-2">
                  <div className="px-4 py-1">
                    <p className="text-xs text-gray-500">Quick Add:</p>
                    <div className="flex space-x-1 mt-1">
                      <button onClick={() => handleAddNode('apiNode')} className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors">API</button>
                      <button onClick={() => handleAddNode('textNode')} className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors">Text</button>
                      <button onClick={() => handleAddNode('shapeNode')} className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors">Shape</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1">
        <ReactFlow
          nodes={reactFlowNodes}
          edges={reactFlowEdges}
          onNodesChange={onNodesChangeHandler}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          connectionMode={ConnectionMode.Bezier}
          defaultEdgeOptions={{
            animated: true,
            style: { strokeWidth: 2, stroke: '#3B82F6' },
          }}
          fitView
          className="bg-gray-50"
        >
          <Background color="#e5e7eb" gap={20} size={1} />
          <Controls className="bg-white border border-gray-200 shadow-lg" />
          <MiniMap
            className="bg-white border border-gray-200 shadow-lg"
            nodeStrokeColor="#3B82F6"
            nodeColor="#E5E7EB"
            nodeBorderRadius={8}
          />
        </ReactFlow>
      </div>

      {/* Sidebar */}
      <NodeSidebar />
    </div>
  );
};