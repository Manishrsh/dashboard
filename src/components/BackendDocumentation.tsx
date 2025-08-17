import React, { useState } from 'react';
import { FileText, Code, Database, Server, GitBranch, AlertCircle, CheckCircle, Copy, ExternalLink } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { APINode } from '../types/workflow';

export const BackendDocumentation: React.FC = () => {
  const { getCurrentNodes, getCurrentDashboard } = useWorkflowStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'endpoints' | 'errors' | 'stack' | 'integration'>('overview');
  const [copied, setCopied] = useState<string | null>(null);

  const dashboard = getCurrentDashboard();
  const nodes = getCurrentNodes();
  const apiNodes = nodes.filter(n => n.type === 'apiNode') as APINode[];

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const generateOpenAPISpec = () => {
    const spec = {
      openapi: '3.0.0',
      info: {
        title: dashboard?.name || 'API Workflow',
        description: dashboard?.description || 'Generated from workflow builder',
        version: '1.0.0',
      },
      servers: [
        {
          url: 'https://api.example.com',
          description: 'Production server',
        },
      ],
      paths: {} as any,
    };

    apiNodes.forEach(node => {
      const path = new URL(node.data.endpoint).pathname;
      const method = node.data.method.toLowerCase();
      
      if (!spec.paths[path]) {
        spec.paths[path] = {};
      }

      spec.paths[path][method] = {
        summary: node.data.name,
        description: node.data.details.description || 'No description provided',
        tags: node.data.details.tags,
        responses: {
          '200': {
            description: 'Successful response',
            content: {
              'application/json': {
                example: node.data.details.expectedResponse ? 
                  JSON.parse(node.data.details.expectedResponse) : {}
              }
            }
          }
        }
      };

      // Add error responses
      node.data.details.manualErrors.forEach(error => {
        spec.paths[path][method].responses[error.statusCode.toString()] = {
          description: error.description,
          content: {
            'application/json': {
              example: {
                error: error.errorMessage,
                message: error.description,
                solution: error.solution
              }
            }
          }
        };
      });

      // Add request body for non-GET methods
      if (method !== 'get' && node.data.payload) {
        spec.paths[path][method].requestBody = {
          required: true,
          content: {
            'application/json': {
              example: JSON.parse(node.data.payload)
            }
          }
        };
      }
    });

    return JSON.stringify(spec, null, 2);
  };

  const generatePostmanCollection = () => {
    const collection = {
      info: {
        name: dashboard?.name || 'API Workflow',
        description: dashboard?.description || 'Generated from workflow builder',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
      },
      item: apiNodes.map(node => ({
        name: node.data.name,
        request: {
          method: node.data.method,
          header: Object.entries(node.data.headers).map(([key, value]) => ({
            key,
            value,
            type: 'text'
          })),
          body: node.data.method !== 'GET' && node.data.payload ? {
            mode: 'raw',
            raw: node.data.payload,
            options: {
              raw: {
                language: 'json'
              }
            }
          } : undefined,
          url: {
            raw: node.data.endpoint,
            protocol: new URL(node.data.endpoint).protocol.slice(0, -1),
            host: new URL(node.data.endpoint).hostname.split('.'),
            path: new URL(node.data.endpoint).pathname.split('/').filter(Boolean)
          }
        },
        response: []
      }))
    };

    return JSON.stringify(collection, null, 2);
  };

  const getUniqueErrors = () => {
    const errors = new Map();
    apiNodes.forEach(node => {
      node.data.details.manualErrors.forEach(error => {
        const key = `${error.statusCode}-${error.errorMessage}`;
        if (!errors.has(key)) {
          errors.set(key, {
            ...error,
            endpoints: [node.data.endpoint],
            nodes: [node.data.name]
          });
        } else {
          const existing = errors.get(key);
          existing.endpoints.push(node.data.endpoint);
          existing.nodes.push(node.data.name);
        }
      });
    });
    return Array.from(errors.values());
  };

  const getStackInfo = () => {
    const domains = new Set();
    const methods = new Set();
    const contentTypes = new Set();
    
    apiNodes.forEach(node => {
      try {
        domains.add(new URL(node.data.endpoint).hostname);
      } catch (e) {
        // Invalid URL
      }
      methods.add(node.data.method);
      if (node.data.headers['Content-Type']) {
        contentTypes.add(node.data.headers['Content-Type']);
      }
    });

    return {
      totalEndpoints: apiNodes.length,
      uniqueDomains: Array.from(domains),
      httpMethods: Array.from(methods),
      contentTypes: Array.from(contentTypes),
      authMethods: apiNodes.filter(n => 
        Object.keys(n.data.headers).some(h => h.toLowerCase().includes('auth'))
      ).length
    };
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: FileText },
    { id: 'endpoints', label: 'API Endpoints', icon: Server },
    { id: 'errors', label: 'Error Handling', icon: AlertCircle },
    { id: 'stack', label: 'Tech Stack', icon: Database },
    { id: 'integration', label: 'Integration', icon: GitBranch },
  ];

  const stackInfo = getStackInfo();
  const uniqueErrors = getUniqueErrors();

  return (
    <div className="bg-white border border-gray-200 rounded-lg">
      {/* Header */}
      <div className="border-b border-gray-200 p-4">
        <div className="flex items-center space-x-2">
          <Code className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-800">Backend Documentation</h2>
        </div>
        <p className="text-sm text-gray-600 mt-1">
          Complete technical documentation for backend developers
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex overflow-x-auto">
          {tabs.map(tab => {
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <IconComponent className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Server className="w-5 h-5 text-blue-600" />
                  <div>
                    <div className="text-sm font-medium text-blue-800">Total Endpoints</div>
                    <div className="text-2xl font-bold text-blue-900">{stackInfo.totalEndpoints}</div>
                  </div>
                </div>
              </div>
              
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Database className="w-5 h-5 text-green-600" />
                  <div>
                    <div className="text-sm font-medium text-green-800">Unique Domains</div>
                    <div className="text-2xl font-bold text-green-900">{stackInfo.uniqueDomains.length}</div>
                  </div>
                </div>
              </div>
              
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <GitBranch className="w-5 h-5 text-purple-600" />
                  <div>
                    <div className="text-sm font-medium text-purple-800">HTTP Methods</div>
                    <div className="text-2xl font-bold text-purple-900">{stackInfo.httpMethods.length}</div>
                  </div>
                </div>
              </div>
              
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-5 h-5 text-orange-600" />
                  <div>
                    <div className="text-sm font-medium text-orange-800">Auth Endpoints</div>
                    <div className="text-2xl font-bold text-orange-900">{stackInfo.authMethods}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Domains</h3>
                <div className="space-y-2">
                  {stackInfo.uniqueDomains.map(domain => (
                    <div key={domain} className="flex items-center space-x-2 p-2 bg-gray-50 rounded">
                      <ExternalLink className="w-4 h-4 text-gray-500" />
                      <span className="font-mono text-sm">{domain}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">HTTP Methods</h3>
                <div className="flex flex-wrap gap-2">
                  {stackInfo.httpMethods.map(method => (
                    <span
                      key={method}
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        method === 'GET' ? 'bg-green-100 text-green-800' :
                        method === 'POST' ? 'bg-blue-100 text-blue-800' :
                        method === 'PUT' ? 'bg-yellow-100 text-yellow-800' :
                        method === 'DELETE' ? 'bg-red-100 text-red-800' :
                        'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {method}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'endpoints' && (
          <div className="space-y-4">
            {apiNodes.map(node => (
              <div key={node.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      node.data.method === 'GET' ? 'bg-green-100 text-green-800' :
                      node.data.method === 'POST' ? 'bg-blue-100 text-blue-800' :
                      node.data.method === 'PUT' ? 'bg-yellow-100 text-yellow-800' :
                      node.data.method === 'DELETE' ? 'bg-red-100 text-red-800' :
                      'bg-purple-100 text-purple-800'
                    }`}>
                      {node.data.method}
                    </span>
                    <h4 className="font-semibold text-gray-800">{node.data.name}</h4>
                  </div>
                  <button
                    onClick={() => copyToClipboard(node.data.curlCommand || '', node.id)}
                    className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800"
                  >
                    {copied === node.id ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied === node.id ? 'Copied!' : 'Copy cURL'}</span>
                  </button>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Endpoint</label>
                    <div className="font-mono text-sm bg-gray-100 p-2 rounded">{node.data.endpoint}</div>
                  </div>
                  
                  {Object.keys(node.data.headers).length > 0 && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">Headers</label>
                      <div className="bg-gray-100 p-2 rounded">
                        {Object.entries(node.data.headers).map(([key, value]) => (
                          <div key={key} className="font-mono text-sm">
                            <span className="text-blue-600">{key}:</span> {value}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {node.data.payload && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">Request Body</label>
                      <pre className="bg-gray-100 p-2 rounded text-sm overflow-x-auto">{node.data.payload}</pre>
                    </div>
                  )}
                  
                  {node.data.details.expectedResponse && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">Expected Response</label>
                      <pre className="bg-gray-100 p-2 rounded text-sm overflow-x-auto">{node.data.details.expectedResponse}</pre>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'errors' && (
          <div className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-yellow-600" />
                <h3 className="font-semibold text-yellow-800">Error Handling Guide</h3>
              </div>
              <p className="text-sm text-yellow-700 mt-2">
                This section documents all known errors that frontend developers have encountered when testing these APIs.
              </p>
            </div>

            {uniqueErrors.map((error, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      error.statusCode >= 500 ? 'bg-red-100 text-red-800' :
                      error.statusCode >= 400 ? 'bg-orange-100 text-orange-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {error.statusCode}
                    </span>
                    <h4 className="font-semibold text-gray-800">{error.errorMessage}</h4>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Description</label>
                    <p className="text-sm text-gray-600">{error.description}</p>
                  </div>
                  
                  {error.solution && (
                    <div>
                      <label className="text-sm font-medium text-gray-700">Solution</label>
                      <p className="text-sm text-green-700 bg-green-50 p-2 rounded">{error.solution}</p>
                    </div>
                  )}
                  
                  <div>
                    <label className="text-sm font-medium text-gray-700">Affected Endpoints</label>
                    <div className="space-y-1">
                      {error.nodes.map((nodeName: string, idx: number) => (
                        <div key={idx} className="text-sm text-gray-600 font-mono bg-gray-100 p-1 rounded">
                          {nodeName}: {error.endpoints[idx]}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'stack' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Technology Stack Analysis</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-gray-700 mb-2">Content Types</h4>
                  <div className="space-y-2">
                    {stackInfo.contentTypes.map(type => (
                      <div key={type} className="flex items-center space-x-2 p-2 bg-gray-50 rounded">
                        <Code className="w-4 h-4 text-gray-500" />
                        <span className="font-mono text-sm">{type}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium text-gray-700 mb-2">Authentication</h4>
                  <div className="space-y-2">
                    {apiNodes.filter(n => 
                      Object.keys(n.data.headers).some(h => h.toLowerCase().includes('auth'))
                    ).map(node => (
                      <div key={node.id} className="p-2 bg-gray-50 rounded">
                        <div className="font-medium text-sm">{node.data.name}</div>
                        <div className="text-xs text-gray-600 font-mono">
                          {Object.entries(node.data.headers)
                            .filter(([key]) => key.toLowerCase().includes('auth'))
                            .map(([key, value]) => `${key}: ${value.substring(0, 20)}...`)
                            .join(', ')
                          }
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'integration' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">OpenAPI Specification</h3>
                <div className="bg-gray-100 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">swagger.json</span>
                    <button
                      onClick={() => copyToClipboard(generateOpenAPISpec(), 'openapi')}
                      className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800"
                    >
                      {copied === 'openapi' ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copied === 'openapi' ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="text-xs bg-white p-2 rounded border max-h-40 overflow-y-auto">
                    {generateOpenAPISpec().substring(0, 500)}...
                  </pre>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Postman Collection</h3>
                <div className="bg-gray-100 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">collection.json</span>
                    <button
                      onClick={() => copyToClipboard(generatePostmanCollection(), 'postman')}
                      className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800"
                    >
                      {copied === 'postman' ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copied === 'postman' ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="text-xs bg-white p-2 rounded border max-h-40 overflow-y-auto">
                    {generatePostmanCollection().substring(0, 500)}...
                  </pre>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Integration Instructions</h3>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2">For Backend Developers:</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Import the OpenAPI spec into your API documentation tool</li>
                  <li>• Use the Postman collection for API testing</li>
                  <li>• Review the error handling section for known frontend issues</li>
                  <li>• Check the stack analysis for compatibility requirements</li>
                  <li>• Monitor the execution logs to understand frontend usage patterns</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};