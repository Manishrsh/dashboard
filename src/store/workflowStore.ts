import { create } from 'zustand';
import { APINode, WorkflowEdge, Dashboard } from '../types/workflow';
import { generateCurlCommand } from '../utils/curlGenerator';

interface WorkflowStore {
  dashboards: Dashboard[];
  currentDashboardId: string | null;
  selectedNode: APINode | null;
  sidebarOpen: boolean;
  
  // Dashboard management
  createDashboard: (name: string, description?: string) => void;
  deleteDashboard: (id: string) => void;
  updateDashboard: (id: string, updates: Partial<Dashboard>) => void;
  setCurrentDashboard: (id: string) => void;
  shareDashboard: (id: string) => string;
  loadSharedDashboard: (shareId: string) => Dashboard | null;
  
  // Node management
  setNodes: (nodes: APINode[]) => void;
  setEdges: (edges: WorkflowEdge[]) => void;
  updateNode: (nodeId: string, data: Partial<APINode['data']>) => void;
  addNode: (position: { x: number; y: number }) => void;
  deleteNode: (nodeId: string) => void;
  setSelectedNode: (node: APINode | null) => void;
  setSidebarOpen: (open: boolean) => void;
  
  // Getters
  getCurrentDashboard: () => Dashboard | null;
  getCurrentNodes: () => APINode[];
  getCurrentEdges: () => WorkflowEdge[];
}

const createDefaultNode = (id: string, position: { x: number; y: number }): APINode => ({
  id,
  type: 'apiNode',
  position,
  data: {
    name: 'New API Call',
    endpoint: 'https://api.example.com/endpoint',
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
    payload: '',
    curlCommand: '',
    details: {
      description: '',
      tags: [],
      expectedResponse: '',
      notes: '',
      documentation: '',
      manualErrors: []
    }
  }
});

const generateShareId = (): string => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  dashboards: [
    {
      id: 'dashboard-1',
      name: 'Main Workflow',
      description: 'Primary API workflow',
      createdAt: new Date(),
      updatedAt: new Date(),
      nodes: [
        {
          id: 'node-1',
          type: 'apiNode',
          position: { x: 100, y: 100 },
          data: {
            name: 'Get Users',
            endpoint: 'https://api.example.com/users',
            method: 'GET',
            headers: { 'Authorization': 'Bearer token', 'Content-Type': 'application/json' },
            payload: '',
            curlCommand: '',
            details: {
              description: 'Fetches all users from the system',
              tags: ['users', 'get', 'list'],
              expectedResponse: '{"users": [{"id": 1, "name": "John"}]}',
              notes: 'This endpoint requires authentication and returns paginated results',
              documentation: 'Returns paginated list of users with basic information',
              manualErrors: [
                {
                  statusCode: 401,
                  errorMessage: 'Unauthorized',
                  description: 'Invalid or missing authentication token',
                  solution: 'Check if Bearer token is valid and not expired'
                },
                {
                  statusCode: 429,
                  errorMessage: 'Too Many Requests',
                  description: 'Rate limit exceeded',
                  solution: 'Wait before making another request or implement exponential backoff'
                }
              ]
            }
          }
        },
        {
          id: 'node-2',
          type: 'apiNode',
          position: { x: 400, y: 200 },
          data: {
            name: 'Create User',
            endpoint: 'https://api.example.com/users',
            method: 'POST',
            headers: { 'Authorization': 'Bearer token', 'Content-Type': 'application/json' },
            payload: '{\n  "name": "John Doe",\n  "email": "john@example.com"\n}',
            curlCommand: '',
            details: {
              description: 'Creates a new user in the system',
              tags: ['users', 'post', 'create'],
              expectedResponse: '{"id": 123, "name": "John Doe", "email": "john@example.com"}',
              notes: 'Requires valid email format and unique email address',
              documentation: 'Creates user with provided data and returns user object with generated ID',
              manualErrors: [
                {
                  statusCode: 400,
                  errorMessage: 'Bad Request',
                  description: 'Invalid email format or missing required fields',
                  solution: 'Validate email format and ensure all required fields are provided'
                },
                {
                  statusCode: 409,
                  errorMessage: 'Conflict',
                  description: 'Email already exists in the system',
                  solution: 'Use a different email address or update existing user'
                }
              ]
            }
          }
        }
      ],
      edges: [
        {
          id: 'edge-1',
          source: 'node-1',
          target: 'node-2',
          animated: true
        }
      ]
    }
  ],
  currentDashboardId: 'dashboard-1',
  selectedNode: null,
  sidebarOpen: false,

  createDashboard: (name, description = '') => {
    const newDashboard: Dashboard = {
      id: `dashboard-${Date.now()}`,
      name,
      description,
      createdAt: new Date(),
      updatedAt: new Date(),
      nodes: [],
      edges: []
    };
    set(state => ({
      dashboards: [...state.dashboards, newDashboard],
      currentDashboardId: newDashboard.id
    }));
  },

  deleteDashboard: (id) => {
    set(state => {
      const filteredDashboards = state.dashboards.filter(d => d.id !== id);
      const newCurrentId = filteredDashboards.length > 0 ? filteredDashboards[0].id : null;
      return {
        dashboards: filteredDashboards,
        currentDashboardId: state.currentDashboardId === id ? newCurrentId : state.currentDashboardId,
        selectedNode: null,
        sidebarOpen: false
      };
    });
  },

  updateDashboard: (id, updates) => {
    set(state => ({
      dashboards: state.dashboards.map(dashboard =>
        dashboard.id === id
          ? { ...dashboard, ...updates, updatedAt: new Date() }
          : dashboard
      )
    }));
  },

  setCurrentDashboard: (id) => {
    set({ currentDashboardId: id, selectedNode: null, sidebarOpen: false });
  },

  shareDashboard: (id) => {
    const shareId = generateShareId();
    set(state => ({
      dashboards: state.dashboards.map(dashboard =>
        dashboard.id === id
          ? { ...dashboard, shareId, isPublic: true, updatedAt: new Date() }
          : dashboard
      )
    }));
    return shareId;
  },

  loadSharedDashboard: (shareId) => {
    const { dashboards } = get();
    return dashboards.find(d => d.shareId === shareId && d.isPublic) || null;
  },

  setNodes: (nodes) => {
    const { currentDashboardId } = get();
    if (!currentDashboardId) return;

    const updatedNodes = nodes.map(node => ({
      ...node,
      data: {
        ...node.data,
        curlCommand: generateCurlCommand(node.data)
      }
    }));

    set(state => ({
      dashboards: state.dashboards.map(dashboard =>
        dashboard.id === currentDashboardId
          ? { ...dashboard, nodes: updatedNodes, updatedAt: new Date() }
          : dashboard
      )
    }));
  },

  setEdges: (edges) => {
    const { currentDashboardId } = get();
    if (!currentDashboardId) return;

    set(state => ({
      dashboards: state.dashboards.map(dashboard =>
        dashboard.id === currentDashboardId
          ? { ...dashboard, edges, updatedAt: new Date() }
          : dashboard
      )
    }));
  },

  updateNode: (nodeId, data) => {
    const { currentDashboardId } = get();
    if (!currentDashboardId) return;

    set(state => ({
      dashboards: state.dashboards.map(dashboard => {
        if (dashboard.id !== currentDashboardId) return dashboard;
        
        const updatedNodes = dashboard.nodes.map(node => {
          if (node.id === nodeId) {
            const updatedData = { ...node.data, ...data };
            return {
              ...node,
              data: {
                ...updatedData,
                curlCommand: generateCurlCommand(updatedData)
              }
            };
          }
          return node;
        });

        return { ...dashboard, nodes: updatedNodes, updatedAt: new Date() };
      }),
      selectedNode: state.selectedNode?.id === nodeId 
        ? { ...state.selectedNode, data: { ...state.selectedNode.data, ...data } }
        : state.selectedNode
    }));
  },

  addNode: (position) => {
    const { currentDashboardId } = get();
    if (!currentDashboardId) return;

    const newNode = createDefaultNode(`node-${Date.now()}`, position);
    newNode.data.curlCommand = generateCurlCommand(newNode.data);

    set(state => ({
      dashboards: state.dashboards.map(dashboard =>
        dashboard.id === currentDashboardId
          ? { 
              ...dashboard, 
              nodes: [...dashboard.nodes, newNode],
              updatedAt: new Date()
            }
          : dashboard
      )
    }));
  },

  deleteNode: (nodeId) => {
    const { currentDashboardId } = get();
    if (!currentDashboardId) return;

    set(state => ({
      dashboards: state.dashboards.map(dashboard => {
        if (dashboard.id !== currentDashboardId) return dashboard;
        
        const filteredNodes = dashboard.nodes.filter(node => node.id !== nodeId);
        const filteredEdges = dashboard.edges.filter(edge => 
          edge.source !== nodeId && edge.target !== nodeId
        );

        return {
          ...dashboard,
          nodes: filteredNodes,
          edges: filteredEdges,
          updatedAt: new Date()
        };
      }),
      selectedNode: null
    }));
  },

  setSelectedNode: (node) => set({ selectedNode: node }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  getCurrentDashboard: () => {
    const { dashboards, currentDashboardId } = get();
    return dashboards.find(d => d.id === currentDashboardId) || null;
  },

  getCurrentNodes: () => {
    const dashboard = get().getCurrentDashboard();
    return dashboard?.nodes || [];
  },

  getCurrentEdges: () => {
    const dashboard = get().getCurrentDashboard();
    return dashboard?.edges || [];
  }
}));