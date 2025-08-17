import { create } from 'zustand';
import { APINode, TextNode, ShapeNode, WorkflowNode, WorkflowEdge, Dashboard } from '../types/workflow';
import { generateCurlCommand } from '../utils/curlGenerator';

interface WorkflowStore {
  dashboards: Dashboard[];
  currentDashboardId: string | null;
  selectedNode: WorkflowNode | null;
  sidebarOpen: boolean;
  currentUser: User;
  
  // Permission management
  setCurrentUser: (user: User) => void;
  canEditDashboard: (dashboardId: string) => boolean;
  canViewDashboard: (dashboardId: string) => boolean;
  
  // Dashboard management
  createDashboard: (name: string, description?: string, permissions?: 'edit' | 'view') => void;
  deleteDashboard: (id: string) => void;
  updateDashboard: (id: string, updates: Partial<Dashboard>) => void;
  setCurrentDashboard: (id: string) => void;
  shareDashboard: (id: string, permissions?: 'edit' | 'view') => string;
  loadSharedDashboard: (shareId: string) => Dashboard | null;
  loadSharedDashboardFromUrl: () => void;
  
  // Node management
  setNodes: (nodes: WorkflowNode[]) => void;
  setEdges: (edges: WorkflowEdge[]) => void;
  updateNode: (nodeId: string, data: Partial<WorkflowNode['data']>) => void;
  addNode: (position: { x: number; y: number }, nodeType?: 'apiNode' | 'textNode' | 'shapeNode') => void;
  deleteNode: (nodeId: string) => void;
  addTextNode: (position: { x: number; y: number }) => void;
  addShapeNode: (position: { x: number; y: number }) => void;
  setSelectedNode: (node: WorkflowNode | null) => void;
  setSidebarOpen: (open: boolean) => void;
  
  // Getters
  getCurrentDashboard: () => Dashboard | null;
  getCurrentNodes: () => WorkflowNode[];
  getCurrentEdges: () => WorkflowEdge[];
}

const createDefaultAPINode = (id: string, position: { x: number; y: number }): APINode => ({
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

const createDefaultTextNode = (id: string, position: { x: number; y: number }): TextNode => ({
  id,
  type: 'textNode',
  position,
  data: {
    text: 'Double-click to edit',
    fontSize: 14,
    fontWeight: 'normal',
    color: '#374151',
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    textAlign: 'left',
    width: 200,
    height: 80,
  }
});

const createDefaultShapeNode = (id: string, position: { x: number; y: number }): ShapeNode => ({
  id,
  type: 'shapeNode',
  position,
  data: {
    shape: 'rectangle',
    width: 120,
    height: 80,
    backgroundColor: '#3B82F6',
    borderColor: '#1E40AF',
    borderWidth: 2,
    text: '',
    textColor: '#ffffff',
    fontSize: 14,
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
      permissions: 'edit',
      createdBy: 'user-1',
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
  currentUser: {
    id: 'user-1',
    name: 'John Doe',
    role: 'owner'
  },

  setCurrentUser: (user) => set({ currentUser: user }),

  canEditDashboard: (dashboardId) => {
    const { dashboards, currentUser } = get();
    const dashboard = dashboards.find(d => d.id === dashboardId);
    if (!dashboard) return false;
    
    // Owner can edit everything
    if (currentUser.role === 'owner') return true;
    
    // Creator can edit their own dashboards
    if (dashboard.createdBy === currentUser.id) return true;
    
    // Check if user is in allowed editors list
    if (dashboard.allowedEditors?.includes(currentUser.id)) return true;
    
    // Check dashboard permissions
    return dashboard.permissions === 'edit';
  },

  canViewDashboard: (dashboardId) => {
    const { dashboards, currentUser } = get();
    const dashboard = dashboards.find(d => d.id === dashboardId);
    if (!dashboard) return false;
    
    // Everyone can view public dashboards
    if (dashboard.isPublic) return true;
    
    // Owner can view everything
    if (currentUser.role === 'owner') return true;
    
    // Creator can view their own dashboards
    if (dashboard.createdBy === currentUser.id) return true;
    
    // Check if user is in allowed editors list
    if (dashboard.allowedEditors?.includes(currentUser.id)) return true;
    
    return true; // Default allow view for now
  },

  createDashboard: (name, description = '', permissions = 'edit') => {
    const { currentUser } = get();
    const newDashboard: Dashboard = {
      id: `dashboard-${Date.now()}`,
      name,
      description,
      createdAt: new Date(),
      updatedAt: new Date(),
      permissions,
      createdBy: currentUser.id,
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
    const updatedDashboard = {
      shareId,
      isPublic: true,
      permissions: permissions || 'view',
      updatedAt: new Date()
    };
    
    set(state => ({
      dashboards: state.dashboards.map(dashboard =>
        dashboard.id === id
          ? { ...dashboard, ...updatedDashboard }
          : dashboard
      )
    }));
    return shareId;
  },

  loadSharedDashboard: (shareId) => {
    const { dashboards } = get();
    return dashboards.find(d => d.shareId === shareId && d.isPublic) || null;
  },

  loadSharedDashboardFromUrl: () => {
    const urlParams = new URLSearchParams(window.location.search);
    const shareId = urlParams.get('share');
    
    if (shareId) {
      const sharedDashboard = get().loadSharedDashboard(shareId);
      if (sharedDashboard) {
        set({ currentDashboardId: sharedDashboard.id });
        return;
      }
      
      // If dashboard not found locally, create a demo shared dashboard
      const demoDashboard: Dashboard = {
        id: `shared-${shareId}`,
        name: 'Shared Workflow',
        description: 'This is a shared workflow dashboard',
        createdAt: new Date(),
        updatedAt: new Date(),
        permissions: 'view',
        shareId: shareId,
        isPublic: true,
        createdBy: 'shared-user',
        nodes: [
          {
            id: 'shared-node-1',
            type: 'apiNode',
            position: { x: 100, y: 100 },
            data: {
              name: 'Get User Profile',
              endpoint: 'https://api.example.com/user/profile',
              method: 'GET',
              headers: { 'Authorization': 'Bearer token', 'Content-Type': 'application/json' },
              payload: '',
              curlCommand: '',
              details: {
                description: 'Fetches user profile information',
                tags: ['user', 'profile', 'get'],
                expectedResponse: '{"id": 1, "name": "John Doe", "email": "john@example.com"}',
                notes: 'This endpoint requires authentication',
                documentation: 'Returns user profile with basic information',
                manualErrors: [
                  {
                    statusCode: 401,
                    errorMessage: 'Unauthorized',
                    description: 'Invalid or missing authentication token',
                    solution: 'Check if Bearer token is valid and not expired'
                  }
                ]
              }
            }
          },
          {
            id: 'shared-text-1',
            type: 'textNode',
            position: { x: 400, y: 50 },
            data: {
              text: 'This is a shared workflow\ndemonstrating API flow',
              fontSize: 14,
              fontWeight: 'semibold',
              color: '#1f2937',
              backgroundColor: '#fef3c7',
              padding: 16,
              borderRadius: 8,
              textAlign: 'center',
              width: 200,
              height: 80,
            }
          }
        ],
        edges: []
      };
      
      set(state => ({
        dashboards: [...state.dashboards, demoDashboard],
        currentDashboardId: demoDashboard.id
      }));
    }
  },
  setNodes: (nodes) => {
    const { currentDashboardId } = get();
    if (!currentDashboardId || !get().canEditDashboard(currentDashboardId)) return;

    const updatedNodes = nodes.map(node => ({
      ...node,
      data: {
        ...node.data,
        ...(node.type === 'apiNode' ? {
          curlCommand: generateCurlCommand(node.data as APINode['data'])
        } : {})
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
    if (!currentDashboardId || !get().canEditDashboard(currentDashboardId)) return;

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
    if (!currentDashboardId || !get().canEditDashboard(currentDashboardId)) return;

    set(state => ({
      dashboards: state.dashboards.map(dashboard => {
        if (dashboard.id !== currentDashboardId) return dashboard;
        
        const updatedNodes = dashboard.nodes.map(node => {
          if (node.id === nodeId) {
            const updatedData = { ...node.data, ...data };
            const updatedNode = {
              ...node,
              data: updatedData
            };
            
            if (node.type === 'apiNode') {
              (updatedNode.data as APINode['data']).curlCommand = generateCurlCommand(updatedData as APINode['data']);
            }
            
            return updatedNode;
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

  addNode: (position, nodeType = 'apiNode') => {
    const { currentDashboardId } = get();
    if (!currentDashboardId || !get().canEditDashboard(currentDashboardId)) return;

    let newNode: WorkflowNode;
    
    switch (nodeType) {
      case 'textNode':
        newNode = createDefaultTextNode(`text-${Date.now()}`, position);
        break;
      case 'shapeNode':
        newNode = createDefaultShapeNode(`shape-${Date.now()}`, position);
        break;
      default:
        newNode = createDefaultAPINode(`node-${Date.now()}`, position);
        if (newNode.type === 'apiNode') {
          (newNode.data as APINode['data']).curlCommand = generateCurlCommand(newNode.data as APINode['data']);
        }
        break;
    }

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

  addTextNode: (position) => {
    get().addNode(position, 'textNode');
  },

  addShapeNode: (position) => {
    get().addNode(position, 'shapeNode');
  },

  deleteNode: (nodeId) => {
    const { currentDashboardId } = get();
    if (!currentDashboardId || !get().canEditDashboard(currentDashboardId)) return;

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