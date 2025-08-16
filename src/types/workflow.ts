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
  type: string;
  position: { x: number; y: number };
  data: {
    name: string;
    endpoint: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    headers: Record<string, string>;
    payload: string;
    curlCommand?: string;
    details: NodeDetails;
  };
}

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
  nodes: APINode[];
  edges: WorkflowEdge[];
  shareId?: string;
  isPublic?: boolean;
}

export interface WorkflowData {
  nodes: APINode[];
  edges: WorkflowEdge[];
}