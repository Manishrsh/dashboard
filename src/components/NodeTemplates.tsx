import React, { useState } from 'react';
import { Plus, X, Save, Trash2, Copy } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { APINode } from '../types/workflow';

interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  nodeData: Partial<APINode['data']>;
  createdAt: Date;
}

const defaultTemplates: Template[] = [
  {
    id: 'rest-get',
    name: 'REST GET Request',
    description: 'Basic GET request with authentication',
    category: 'REST API',
    nodeData: {
      method: 'GET',
      headers: {
        'Authorization': 'Bearer {{token}}',
        'Content-Type': 'application/json'
      },
      details: {
        description: 'Fetch data from REST API endpoint',
        tags: ['rest', 'get', 'fetch'],
        expectedResponse: '{"data": [], "status": "success"}',
        notes: 'Replace {{token}} with actual bearer token',
        documentation: '',
        manualErrors: [
          {
            statusCode: 401,
            errorMessage: 'Unauthorized',
            description: 'Invalid or expired token',
            solution: 'Check authentication token and refresh if needed'
          }
        ]
      }
    },
    createdAt: new Date()
  },
  {
    id: 'rest-post',
    name: 'REST POST Request',
    description: 'Create new resource via POST',
    category: 'REST API',
    nodeData: {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer {{token}}',
        'Content-Type': 'application/json'
      },
      payload: '{\n  "name": "{{name}}",\n  "email": "{{email}}"\n}',
      details: {
        description: 'Create new resource in the system',
        tags: ['rest', 'post', 'create'],
        expectedResponse: '{"id": 123, "status": "created"}',
        notes: 'Replace template variables with actual values',
        documentation: '',
        manualErrors: [
          {
            statusCode: 400,
            errorMessage: 'Bad Request',
            description: 'Invalid request data',
            solution: 'Validate request payload format and required fields'
          }
        ]
      }
    },
    createdAt: new Date()
  },
  {
    id: 'graphql-query',
    name: 'GraphQL Query',
    description: 'GraphQL query request',
    category: 'GraphQL',
    nodeData: {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer {{token}}',
        'Content-Type': 'application/json'
      },
      payload: '{\n  "query": "query { users { id name email } }"\n}',
      details: {
        description: 'Execute GraphQL query',
        tags: ['graphql', 'query'],
        expectedResponse: '{"data": {"users": []}}',
        notes: 'GraphQL endpoint typically uses POST method',
        documentation: '',
        manualErrors: []
      }
    },
    createdAt: new Date()
  }
];

export const NodeTemplates: React.FC = () => {
  const { addNode } = useWorkflowStore();
  const [templates, setTemplates] = useState<Template[]>(defaultTemplates);
  const [showTemplates, setShowTemplates] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    category: 'Custom'
  });

  const categories = ['all', ...Array.from(new Set(templates.map(t => t.category)))];

  const filteredTemplates = selectedCategory === 'all' 
    ? templates 
    : templates.filter(t => t.category === selectedCategory);

  const handleUseTemplate = (template: Template) => {
    const position = {
      x: Math.random() * 400 + 100,
      y: Math.random() * 300 + 100,
    };
    
    // Create node with template data
    addNode(position);
    // Note: In a real implementation, you'd need to update the node with template data
    setShowTemplates(false);
  };

  const handleSaveAsTemplate = () => {
    // This would typically save the current selected node as a template
    // For now, we'll just close the modal
    setShowCreateTemplate(false);
    setNewTemplate({ name: '', description: '', category: 'Custom' });
  };

  return (
    <>
      <button
        onClick={() => setShowTemplates(true)}
        className="flex items-center space-x-2 px-3 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
      >
        <Copy className="w-4 h-4" />
        <span>Templates</span>
      </button>

      {/* Templates Modal */}
      {showTemplates && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-4/5 max-w-4xl max-h-4/5 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Node Templates</h2>
                <p className="text-gray-600">Choose from pre-built templates to speed up your workflow</p>
              </div>
              <button
                onClick={() => setShowTemplates(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex">
              {/* Categories Sidebar */}
              <div className="w-48 bg-gray-50 border-r border-gray-200 p-4">
                <h3 className="text-sm font-medium text-gray-700 mb-3">Categories</h3>
                <div className="space-y-1">
                  {categories.map(category => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${
                        selectedCategory === category
                          ? 'bg-blue-100 text-blue-800'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {category === 'all' ? 'All Templates' : category}
                    </button>
                  ))}
                </div>
              </div>

              {/* Templates Grid */}
              <div className="flex-1 p-6 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTemplates.map(template => (
                    <div key={template.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-medium text-gray-800">{template.name}</h4>
                          <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                        </div>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                          {template.category}
                        </span>
                      </div>
                      
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 text-xs rounded ${
                            template.nodeData.method === 'GET' ? 'bg-green-100 text-green-800' :
                            template.nodeData.method === 'POST' ? 'bg-blue-100 text-blue-800' :
                            template.nodeData.method === 'PUT' ? 'bg-yellow-100 text-yellow-800' :
                            template.nodeData.method === 'DELETE' ? 'bg-red-100 text-red-800' :
                            'bg-purple-100 text-purple-800'
                          }`}>
                            {template.nodeData.method}
                          </span>
                        </div>
                        
                        {template.nodeData.details?.tags && template.nodeData.details.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {template.nodeData.details.tags.slice(0, 3).map(tag => (
                              <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleUseTemplate(template)}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm py-2 rounded-lg transition-colors"
                      >
                        Use Template
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};