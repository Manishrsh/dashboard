export interface ManualError {
  statusCode: number;
  errorMessage: string;
  description: string;
  solution?: string;
}

export interface NodeDetails {
  description: string;
  tags: string[];
  expectedResponse: string;
  notes: string;
  documentation: string;
  manualErrors: ManualError[];
}

export interface APINode {
  id: string;
  type: 'apiNode' | 'textNode' | 'shapeNode';
  position: { x: number; y: number };
  data: {
    name: string;
    endpoint: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    headers: Record<string, string>;
    payload: string;
    curlCommand?: string;
    requestExample?: string;
    responseExample?: string;
    statusCode?: number;
    responseTime?: number;
    lastTested?: Date;
    testResults?: TestResult[];
    details: NodeDetails;
  };
}

export interface TestResult {
  id: string;
  timestamp: Date;
  success: boolean;
  statusCode: number;
  responseTime: number;
  errorMessage?: string;
  requestData: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
  };
  responseData: {
    status: number;
    headers: Record<string, string>;
    body: string;
    size: number;
  };
}

export interface FlowExecution {
  id: string;
  dashboardId: string;
  startTime: Date;
  endTime?: Date;
  status: 'running' | 'completed' | 'failed' | 'paused';
  currentNodeId?: string;
  executedNodes: string[];
  failedNodes: string[];
  results: Record<string, TestResult>;
  totalNodes: number;
  completedNodes: number;
}

export interface BackendIntegration {
  id: string;
  name: string;
  baseUrl: string;
  authType: 'none' | 'bearer' | 'basic' | 'apikey';
  authConfig: Record<string, string>;
  healthCheckEndpoint?: string;
  documentation?: string;
  version?: string;
  maintainer?: string;
}

export interface TextNode {
  id: string;
  type: 'textNode';
  position: { x: number; y: number };
  data: {
    text: string;
    fontSize: number;
    fontWeight: 'normal' | 'bold' | 'semibold';
    color: string;
    backgroundColor: string;
    padding: number;
    borderRadius: number;
    textAlign: 'left' | 'center' | 'right';
    width: number;
    height: number;
  };
}

export interface ShapeNode {
  id: string;
  type: 'shapeNode';
  position: { x: number; y: number };
  data: {
    shape: 'rectangle' | 'circle' | 'diamond' | 'triangle' | 'arrow';
    width: number;
    height: number;
    backgroundColor: string;
    borderColor: string;
    borderWidth: number;
    text: string;
    textColor: string;
    fontSize: number;
  };
}

export type WorkflowNode = APINode | TextNode | ShapeNode;

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  type?: string;
  animated?: boolean;
}

export interface Dashboard {
  id: string;
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  shareId?: string;
  isPublic?: boolean;
  permissions: 'edit' | 'view';
  createdBy?: string;
  allowedEditors?: string[];
}

export interface WorkflowData {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface User {
  id: string;
  name: string;
  role: 'owner' | 'editor' | 'viewer';
}