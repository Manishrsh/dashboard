import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, RotateCcw, Clock, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { FlowExecution, TestResult, APINode } from '../types/workflow';

export const FlowExecutor: React.FC = () => {
  const { getCurrentNodes, getCurrentEdges, getCurrentDashboard } = useWorkflowStore();
  const [execution, setExecution] = useState<FlowExecution | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionLog, setExecutionLog] = useState<string[]>([]);

  const nodes = getCurrentNodes();
  const edges = getCurrentEdges();
  const dashboard = getCurrentDashboard();

  const executeNode = async (node: APINode): Promise<TestResult> => {
    const startTime = Date.now();
    
    try {
      // Log the request
      const logEntry = `🚀 Executing ${node.data.method} ${node.data.endpoint}`;
      setExecutionLog(prev => [...prev, logEntry]);

      // Simulate API call (in real app, this would be actual HTTP request)
      const response = await fetch(node.data.endpoint, {
        method: node.data.method,
        headers: node.data.headers,
        body: node.data.method !== 'GET' ? node.data.payload : undefined,
      });

      const responseTime = Date.now() - startTime;
      const responseBody = await response.text();

      const result: TestResult = {
        id: `test-${Date.now()}`,
        timestamp: new Date(),
        success: response.ok,
        statusCode: response.status,
        responseTime,
        requestData: {
          url: node.data.endpoint,
          method: node.data.method,
          headers: node.data.headers,
          body: node.data.payload || undefined,
        },
        responseData: {
          status: response.status,
          headers: Object.fromEntries(response.headers.entries()),
          body: responseBody,
          size: responseBody.length,
        },
      };

      if (!response.ok) {
        result.errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        setExecutionLog(prev => [...prev, `❌ Failed: ${result.errorMessage}`]);
      } else {
        setExecutionLog(prev => [...prev, `✅ Success: ${response.status} (${responseTime}ms)`]);
      }

      return result;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      setExecutionLog(prev => [...prev, `💥 Error: ${errorMessage}`]);

      return {
        id: `test-${Date.now()}`,
        timestamp: new Date(),
        success: false,
        statusCode: 0,
        responseTime,
        errorMessage,
        requestData: {
          url: node.data.endpoint,
          method: node.data.method,
          headers: node.data.headers,
          body: node.data.payload || undefined,
        },
        responseData: {
          status: 0,
          headers: {},
          body: '',
          size: 0,
        },
      };
    }
  };

  const executeFlow = async () => {
    if (!dashboard) return;

    const apiNodes = nodes.filter(n => n.type === 'apiNode') as APINode[];
    if (apiNodes.length === 0) return;

    setIsExecuting(true);
    setExecutionLog([`🎯 Starting flow execution for "${dashboard.name}"`]);

    const newExecution: FlowExecution = {
      id: `exec-${Date.now()}`,
      dashboardId: dashboard.id,
      startTime: new Date(),
      status: 'running',
      executedNodes: [],
      failedNodes: [],
      results: {},
      totalNodes: apiNodes.length,
      completedNodes: 0,
    };

    setExecution(newExecution);

    // Execute nodes in sequence (in real app, this could follow edge connections)
    for (const node of apiNodes) {
      setExecution(prev => prev ? { ...prev, currentNodeId: node.id } : null);
      
      const result = await executeNode(node);
      
      setExecution(prev => {
        if (!prev) return null;
        
        const updatedExecution = {
          ...prev,
          executedNodes: [...prev.executedNodes, node.id],
          completedNodes: prev.completedNodes + 1,
          results: { ...prev.results, [node.id]: result },
        };

        if (!result.success) {
          updatedExecution.failedNodes.push(node.id);
        }

        return updatedExecution;
      });

      // Small delay to show progress
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setExecution(prev => {
      if (!prev) return null;
      return {
        ...prev,
        status: prev.failedNodes.length > 0 ? 'failed' : 'completed',
        endTime: new Date(),
        currentNodeId: undefined,
      };
    });

    setIsExecuting(false);
    setExecutionLog(prev => [...prev, `🏁 Flow execution completed`]);
  };

  const stopExecution = () => {
    setIsExecuting(false);
    setExecution(prev => prev ? { ...prev, status: 'paused', endTime: new Date() } : null);
    setExecutionLog(prev => [...prev, `⏹️ Flow execution stopped`]);
  };

  const clearResults = () => {
    setExecution(null);
    setExecutionLog([]);
  };

  const getStatusIcon = (status: FlowExecution['status']) => {
    switch (status) {
      case 'running': return <Clock className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'paused': return <Pause className="w-4 h-4 text-yellow-500" />;
      default: return null;
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <h3 className="text-lg font-semibold text-gray-800">Flow Execution</h3>
          {execution && (
            <div className="flex items-center space-x-2">
              {getStatusIcon(execution.status)}
              <span className="text-sm text-gray-600">
                {execution.completedNodes}/{execution.totalNodes} nodes
              </span>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {!isExecuting ? (
            <button
              onClick={executeFlow}
              disabled={nodes.filter(n => n.type === 'apiNode').length === 0}
              className="flex items-center space-x-2 px-3 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-lg transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Execute Flow</span>
            </button>
          ) : (
            <button
              onClick={stopExecution}
              className="flex items-center space-x-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              <Square className="w-4 h-4" />
              <span>Stop</span>
            </button>
          )}
          
          <button
            onClick={clearResults}
            className="flex items-center space-x-2 px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Execution Progress */}
      {execution && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Progress</span>
            <span className="text-sm text-gray-600">
              {Math.round((execution.completedNodes / execution.totalNodes) * 100)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-300 ${
                execution.status === 'failed' ? 'bg-red-500' :
                execution.status === 'completed' ? 'bg-green-500' : 'bg-blue-500'
              }`}
              style={{ width: `${(execution.completedNodes / execution.totalNodes) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Execution Log */}
      {executionLog.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Execution Log</h4>
          <div className="bg-gray-900 text-green-400 p-3 rounded-lg font-mono text-sm max-h-40 overflow-y-auto">
            {executionLog.map((log, index) => (
              <div key={index} className="mb-1">
                <span className="text-gray-500">[{new Date().toLocaleTimeString()}]</span> {log}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results Summary */}
      {execution && execution.status !== 'running' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <div className="text-sm font-medium text-green-800">Successful</div>
                <div className="text-lg font-bold text-green-900">
                  {execution.executedNodes.length - execution.failedNodes.length}
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <XCircle className="w-5 h-5 text-red-500" />
              <div>
                <div className="text-sm font-medium text-red-800">Failed</div>
                <div className="text-lg font-bold text-red-900">{execution.failedNodes.length}</div>
              </div>
            </div>
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-blue-500" />
              <div>
                <div className="text-sm font-medium text-blue-800">Duration</div>
                <div className="text-lg font-bold text-blue-900">
                  {execution.endTime && execution.startTime ? 
                    `${Math.round((execution.endTime.getTime() - execution.startTime.getTime()) / 1000)}s` : 
                    'N/A'
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};