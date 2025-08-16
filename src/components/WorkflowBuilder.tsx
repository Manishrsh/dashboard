import React, { useCallback, useEffect } from 'react';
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
import { Plus } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { CustomNode } from './CustomNode';
import { NodeSidebar } from './NodeSidebar';
import { DashboardManager } from './DashboardManager';
import '@xyflow/react/dist/style.css';

const nodeTypes = {
  apiNode: CustomNode,
};

export const WorkflowBuilder: React.FC = () => {
  const { 
    getCurrentNodes, 
    getCurrentEdges, 
    getCurrentDashboard,
    addNode, 
    setNodes, 
    setEdges 
  } = useWorkflowStore();
  
  const currentDashboard = getCurrentDashboard();
  const nodes = getCurrentNodes();
  const edges = getCurrentEdges();
  
  const [reactFlowNodes, setReactFlowNodes, onNodesChange] = useNodesState(nodes);
  const [reactFlowEdges, setReactFlowEdges, onEdgesChange] = useEdgesState(edges);

  // Sync with store when dashboard changes
  useEffect(() => {
    setReactFlowNodes(nodes);
    setReactFlowEdges(edges);
  }, [nodes, edges, setReactFlowNodes, setReactFlowEdges]);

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

  const handleAddNode = () => {
    const centerPosition = {
      x: Math.random() * 400 + 100,
      y: Math.random() * 300 + 100,
    };
    addNode(centerPosition);
  };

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

      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">API Workflow Builder</h1>
            <p className="text-gray-600">
              {currentDashboard.name} - {currentDashboard.description || 'Design and visualize your API workflow'}
            </p>
          </div>
          <button
            onClick={handleAddNode}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Node</span>
          </button>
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