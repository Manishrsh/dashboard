import React, { useState } from 'react';
import { X, Copy, Check, Plus, Trash2 } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { APINode, TextNode, ShapeNode } from '../types/workflow';

export const NodeSidebar: React.FC = () => {
  const { selectedNode, sidebarOpen, setSidebarOpen, updateNode } = useWorkflowStore();
  const [activeTab, setActiveTab] = useState<'details' | 'info' | 'errors' | 'curl' | 'style'>('details');
  const [copied, setCopied] = useState(false);

  if (!sidebarOpen || !selectedNode) return null;

  const isAPINode = selectedNode.type === 'apiNode';
  const isTextNode = selectedNode.type === 'textNode';
  const isShapeNode = selectedNode.type === 'shapeNode';

  const handleInputChange = (field: string, value: any) => {
    updateNode(selectedNode.id, { [field]: value });
  };

  const handleDetailsChange = (field: string, value: any) => {
    if (!isAPINode) return;
    const updatedDetails = { ...selectedNode.data.details, [field]: value };
    updateNode(selectedNode.id, { details: updatedDetails });
  };

  const handleHeaderChange = (key: string, value: string, oldKey?: string) => {
    if (!isAPINode) return;
    const newHeaders = { ...selectedNode.data.headers };
    
    if (oldKey && oldKey !== key) {
      delete newHeaders[oldKey];
    }
    
    if (value.trim()) {
      newHeaders[key] = value;
    } else {
      delete newHeaders[key];
    }
    
    updateNode(selectedNode.id, { headers: newHeaders });
  };

  const addHeader = () => {
    if (!isAPINode) return;
    const newHeaders = { ...selectedNode.data.headers, '': '' };
    updateNode(selectedNode.id, { headers: newHeaders });
  };

  const removeHeader = (key: string) => {
    if (!isAPINode) return;
    const newHeaders = { ...selectedNode.data.headers };
    delete newHeaders[key];
    updateNode(selectedNode.id, { headers: newHeaders });
  };

  const addTag = () => {
    if (!isAPINode) return;
    const newTags = [...selectedNode.data.details.tags, ''];
    handleDetailsChange('tags', newTags);
  };

  const updateTag = (index: number, value: string) => {
    if (!isAPINode) return;
    const newTags = [...selectedNode.data.details.tags];
    newTags[index] = value;
    handleDetailsChange('tags', newTags.filter(tag => tag.trim()));
  };

  const removeTag = (index: number) => {
    if (!isAPINode) return;
    const newTags = selectedNode.data.details.tags.filter((_, i) => i !== index);
    handleDetailsChange('tags', newTags);
  };

  const addError = () => {
    if (!isAPINode) return;
    const newErrors = [...selectedNode.data.details.manualErrors, {
      statusCode: 400,
      errorMessage: '',
      description: '',
      solution: ''
    }];
    handleDetailsChange('manualErrors', newErrors);
  };

  const updateError = (index: number, field: string, value: any) => {
    if (!isAPINode) return;
    const newErrors = [...selectedNode.data.details.manualErrors];
    newErrors[index] = { ...newErrors[index], [field]: value };
    handleDetailsChange('manualErrors', newErrors);
  };

  const removeError = (index: number) => {
    if (!isAPINode) return;
    const newErrors = selectedNode.data.details.manualErrors.filter((_, i) => i !== index);
    handleDetailsChange('manualErrors', newErrors);
  };

  const copyCurl = async () => {
    if (!isAPINode) return;
    try {
      await navigator.clipboard.writeText((selectedNode.data as APINode['data']).curlCommand || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy CURL command:', err);
    }
  };

  const getNodeTitle = () => {
    if (isAPINode) return 'API Node Configuration';
    if (isTextNode) return 'Text Node Configuration';
    if (isShapeNode) return 'Shape Node Configuration';
    return 'Node Configuration';
  };

  const getTabs = () => {
    if (isAPINode) {
      return [
        { id: 'details', label: 'API Details' },
        { id: 'info', label: 'Info' },
        { id: 'errors', label: 'Errors' },
        { id: 'curl', label: 'CURL' }
      ];
    } else if (isTextNode) {
      return [
        { id: 'details', label: 'Text' },
        { id: 'style', label: 'Style' }
      ];
    } else if (isShapeNode) {
      return [
        { id: 'details', label: 'Shape' },
        { id: 'style', label: 'Style' }
      ];
    }
    return [];
  };

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white border-l border-gray-200 shadow-xl z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-800">{getNodeTitle()}</h2>
        <button
          onClick={() => setSidebarOpen(false)}
          className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex">
          {getTabs().map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'details' && isAPINode && (
          <div className="space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                type="text"
                value={selectedNode.data.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Method */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
              <select
                value={selectedNode.data.method}
                onChange={(e) => handleInputChange('method', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
                <option value="PATCH">PATCH</option>
              </select>
            </div>

            {/* Endpoint */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Endpoint</label>
              <input
                type="url"
                value={selectedNode.data.endpoint}
                onChange={(e) => handleInputChange('endpoint', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://api.example.com/endpoint"
              />
            </div>

            {/* Headers */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">Headers</label>
                <button
                  onClick={addHeader}
                  className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
                >
                  + Add Header
                </button>
              </div>
              <div className="space-y-2">
                {Object.entries(selectedNode.data.headers).map(([key, value], index) => (
                  <div key={`${key}-${index}`} className="flex space-x-2">
                    <input
                      type="text"
                      value={key}
                      onChange={(e) => handleHeaderChange(e.target.value, value, key)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      placeholder="Header name"
                    />
                    <input
                      type="text"
                      value={value}
                      onChange={(e) => handleHeaderChange(key, e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      placeholder="Header value"
                    />
                    <button
                      onClick={() => removeHeader(key)}
                      className="px-2 py-2 text-red-600 hover:text-red-800 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Payload */}
            {(selectedNode.data as APINode['data']).method !== 'GET' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payload</label>
                <textarea
                  value={selectedNode.data.payload}
                  onChange={(e) => handleInputChange('payload', e.target.value)}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                  placeholder="Request body (JSON, XML, etc.)"
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'info' && isAPINode && (
          <div className="space-y-4">
            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={selectedNode.data.details.description}
                onChange={(e) => handleDetailsChange('description', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Describe what this API call does..."
              />
            </div>

            {/* Tags */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">Tags</label>
                <button
                  onClick={addTag}
                  className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
                >
                  + Add Tag
                </button>
              </div>
              <div className="space-y-2">
                {(selectedNode.data as APINode['data']).details.tags.map((tag, index) => (
                  <div key={index} className="flex space-x-2">
                    <input
                      type="text"
                      value={tag}
                      onChange={(e) => updateTag(index, e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      placeholder="Tag name"
                    />
                    <button
                      onClick={() => removeTag(index)}
                      className="px-2 py-2 text-red-600 hover:text-red-800 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Expected Response */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expected Response</label>
              <textarea
                value={(selectedNode.data as APINode['data']).details.expectedResponse}
                onChange={(e) => handleDetailsChange('expectedResponse', e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                placeholder="Expected JSON response..."
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea
                value={(selectedNode.data as APINode['data']).details.notes}
                onChange={(e) => handleDetailsChange('notes', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Additional notes or comments..."
              />
            </div>

            {/* Documentation */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Documentation</label>
              <textarea
                value={(selectedNode.data as APINode['data']).details.documentation}
                onChange={(e) => handleDetailsChange('documentation', e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Link to documentation or detailed explanation..."
              />
            </div>
          </div>
        )}

        {activeTab === 'errors' && isAPINode && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-gray-700">Manual Error Documentation</h3>
              <button
                onClick={addError}
                className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Error</span>
              </button>
            </div>

            <div className="space-y-4">
              {(selectedNode.data as APINode['data']).details.manualErrors.map((error, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-medium text-gray-800">Error #{index + 1}</h4>
                    <button
                      onClick={() => removeError(index)}
                      className="text-red-600 hover:text-red-800 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div className="flex space-x-2">
                      <div className="flex-1">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Status Code</label>
                        <input
                          type="number"
                          min="100"
                          max="599"
                          value={error.statusCode}
                          onChange={(e) => updateError(index, 'statusCode', parseInt(e.target.value))}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div className="flex-2">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Error Message</label>
                        <input
                          type="text"
                          value={error.errorMessage}
                          onChange={(e) => updateError(index, 'errorMessage', e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                          placeholder="e.g., Bad Request"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                      <textarea
                        value={error.description}
                        onChange={(e) => updateError(index, 'description', e.target.value)}
                        rows={2}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Describe when this error occurs..."
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Solution (Optional)</label>
                      <textarea
                        value={error.solution || ''}
                        onChange={(e) => updateError(index, 'solution', e.target.value)}
                        rows={2}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        placeholder="How to fix or handle this error..."
                      />
                    </div>
                  </div>
                </div>
              ))}

              {(selectedNode.data as APINode['data']).details.manualErrors.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <p className="text-sm">No errors documented yet.</p>
                  <p className="text-xs mt-1">Add errors you've encountered when testing this API.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'curl' && isAPINode && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">Generated CURL Command</label>
              <button
                onClick={copyCurl}
                className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800 transition-colors"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
            <pre className="bg-gray-100 p-4 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap border">
              {(selectedNode.data as APINode['data']).curlCommand}
            </pre>
          </div>
        )}

        {/* Text Node Configuration */}
        {activeTab === 'details' && isTextNode && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Text Content</label>
              <textarea
                value={(selectedNode.data as TextNode['data']).text}
                onChange={(e) => handleInputChange('text', e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter your text here..."
              />
            </div>
          </div>
        )}

        {activeTab === 'style' && isTextNode && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Width</label>
                <input
                  type="number"
                  value={(selectedNode.data as TextNode['data']).width}
                  onChange={(e) => handleInputChange('width', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Height</label>
                <input
                  type="number"
                  value={(selectedNode.data as TextNode['data']).height}
                  onChange={(e) => handleInputChange('height', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="30"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Font Size</label>
              <input
                type="number"
                value={(selectedNode.data as TextNode['data']).fontSize}
                onChange={(e) => handleInputChange('fontSize', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="8"
                max="72"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Font Weight</label>
              <select
                value={(selectedNode.data as TextNode['data']).fontWeight}
                onChange={(e) => handleInputChange('fontWeight', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="normal">Normal</option>
                <option value="semibold">Semi Bold</option>
                <option value="bold">Bold</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Text Align</label>
              <select
                value={(selectedNode.data as TextNode['data']).textAlign}
                onChange={(e) => handleInputChange('textAlign', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Text Color</label>
                <input
                  type="color"
                  value={(selectedNode.data as TextNode['data']).color}
                  onChange={(e) => handleInputChange('color', e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Background</label>
                <input
                  type="color"
                  value={(selectedNode.data as TextNode['data']).backgroundColor}
                  onChange={(e) => handleInputChange('backgroundColor', e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Padding</label>
                <input
                  type="number"
                  value={(selectedNode.data as TextNode['data']).padding}
                  onChange={(e) => handleInputChange('padding', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Border Radius</label>
                <input
                  type="number"
                  value={(selectedNode.data as TextNode['data']).borderRadius}
                  onChange={(e) => handleInputChange('borderRadius', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
              </div>
            </div>
          </div>
        )}

        {/* Shape Node Configuration */}
        {activeTab === 'details' && isShapeNode && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shape Type</label>
              <select
                value={(selectedNode.data as ShapeNode['data']).shape}
                onChange={(e) => handleInputChange('shape', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="rectangle">Rectangle</option>
                <option value="circle">Circle</option>
                <option value="diamond">Diamond</option>
                <option value="triangle">Triangle</option>
                <option value="arrow">Arrow</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Text (Optional)</label>
              <input
                type="text"
                value={(selectedNode.data as ShapeNode['data']).text}
                onChange={(e) => handleInputChange('text', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter text for shape..."
              />
            </div>
          </div>
        )}

        {activeTab === 'style' && isShapeNode && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Width</label>
                <input
                  type="number"
                  value={(selectedNode.data as ShapeNode['data']).width}
                  onChange={(e) => handleInputChange('width', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Height</label>
                <input
                  type="number"
                  value={(selectedNode.data as ShapeNode['data']).height}
                  onChange={(e) => handleInputChange('height', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="20"
                />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fill Color</label>
                <input
                  type="color"
                  value={(selectedNode.data as ShapeNode['data']).backgroundColor}
                  onChange={(e) => handleInputChange('backgroundColor', e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Border Color</label>
                <input
                  type="color"
                  value={(selectedNode.data as ShapeNode['data']).borderColor}
                  onChange={(e) => handleInputChange('borderColor', e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
              </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Border Width</label>
                <input
                  type="number"
                  value={(selectedNode.data as ShapeNode['data']).borderWidth}
                  onChange={(e) => handleInputChange('borderWidth', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Text Color</label>
                <input
                  type="color"
                  value={(selectedNode.data as ShapeNode['data']).textColor}
                  onChange={(e) => handleInputChange('textColor', e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Text Size</label>
              <input
                type="number"
                value={(selectedNode.data as ShapeNode['data']).fontSize}
                onChange={(e) => handleInputChange('fontSize', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="8"
                max="48"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};