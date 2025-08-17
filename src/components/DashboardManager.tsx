import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Check, X, Share2, Copy } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';

export const DashboardManager: React.FC = () => {
  const { 
    dashboards, 
    currentDashboardId, 
    currentUser,
    canEditDashboard,
    canViewDashboard,
    createDashboard, 
    deleteDashboard, 
    updateDashboard, 
    setCurrentDashboard,
    shareDashboard
  } = useWorkflowStore();
  
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newDashboardName, setNewDashboardName] = useState('');
  const [newDashboardDescription, setNewDashboardDescription] = useState('');
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [shareModalId, setShareModalId] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [sharePermissions, setSharePermissions] = useState<'edit' | 'view'>('view');
  const [newDashboardPermissions, setNewDashboardPermissions] = useState<'edit' | 'view'>('edit');

  const handleCreateDashboard = () => {
    if (newDashboardName.trim()) {
      createDashboard(newDashboardName.trim(), newDashboardDescription.trim(), newDashboardPermissions);
      setNewDashboardName('');
      setNewDashboardDescription('');
      setNewDashboardPermissions('edit');
      setShowCreateForm(false);
    }
  };

  const handleStartEdit = (dashboard: any) => {
    if (!canEditDashboard(dashboard.id)) return;
    setEditingId(dashboard.id);
    setEditName(dashboard.name);
    setEditDescription(dashboard.description);
  };

  const handleSaveEdit = () => {
    if (editingId && editName.trim()) {
      updateDashboard(editingId, {
        name: editName.trim(),
        description: editDescription.trim()
      });
      setEditingId(null);
      setEditName('');
      setEditDescription('');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditDescription('');
  };

  const handleDeleteDashboard = (id: string) => {
    if (dashboards.length > 1 && canEditDashboard(id) && confirm('Are you sure you want to delete this dashboard?')) {
      deleteDashboard(id);
    }
  };

  const handleShareDashboard = (id: string) => {
    if (!canEditDashboard(id)) return;
    const shareId = shareDashboard(id, sharePermissions);
    const url = `${window.location.origin}${window.location.pathname}?share=${shareId}`;
    setShareUrl(url);
    setShareModalId(id);
  };

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy share URL:', err);
    }
  };

  return (
    <>
      <div className="bg-white border-b border-gray-200">
        <div className="px-4 py-2">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-medium text-gray-700">Dashboards</h2>
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-800 transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>New</span>
            </button>
          </div>

          {/* Dashboard Tabs */}
          <div className="flex items-center space-x-1 overflow-x-auto">
            {dashboards.filter(d => canViewDashboard(d.id)).map((dashboard) => (
              <div key={dashboard.id} className="flex-shrink-0">
                {editingId === dashboard.id ? (
                  <div className="flex items-center space-x-2 bg-gray-50 p-2 rounded-lg">
                    <div className="space-y-1">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-32 px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Dashboard name"
                      />
                      <input
                        type="text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-32 px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Description"
                      />
                    </div>
                    <div className="flex flex-col space-y-1">
                      <button
                        onClick={handleSaveEdit}
                        className="p-1 text-green-600 hover:text-green-800 transition-colors"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="p-1 text-gray-600 hover:text-gray-800 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`group flex items-center space-x-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                      currentDashboardId === dashboard.id
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    }`}
                    onClick={() => setCurrentDashboard(dashboard.id)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{dashboard.name}</div>
                      {dashboard.description && (
                        <div className="text-xs text-gray-500 truncate">{dashboard.description}</div>
                      )}
                      <div className="flex items-center space-x-2 mt-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          dashboard.permissions === 'edit' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {dashboard.permissions}
                        </span>
                        {dashboard.createdBy === currentUser.id && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                            Owner
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {canEditDashboard(dashboard.id) && (
                        <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleShareDashboard(dashboard.id);
                        }}
                        className="p-1 text-gray-500 hover:text-green-600 transition-colors"
                        title="Share Dashboard"
                      >
                        <Share2 className="w-3 h-3" />
                      </button>
                      )}
                      {canEditDashboard(dashboard.id) && (
                        <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEdit(dashboard);
                        }}
                        className="p-1 text-gray-500 hover:text-blue-600 transition-colors"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      )}
                      {dashboards.length > 1 && canEditDashboard(dashboard.id) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteDashboard(dashboard.id);
                          }}
                          className="p-1 text-gray-500 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Create Dashboard Form */}
          {showCreateForm && (
            <div className="mt-2 p-3 bg-gray-50 rounded-lg">
              <div className="space-y-2">
                <input
                  type="text"
                  value={newDashboardName}
                  onChange={(e) => setNewDashboardName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Dashboard name"
                  autoFocus
                />
                <input
                  type="text"
                  value={newDashboardDescription}
                  onChange={(e) => setNewDashboardDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Description (optional)"
                />
                <select
                  value={newDashboardPermissions}
                  onChange={(e) => setNewDashboardPermissions(e.target.value as 'edit' | 'view')}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="edit">Editable Dashboard</option>
                  <option value="view">View-Only Dashboard</option>
                </select>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCreateDashboard}
                    className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Create
                  </button>
                  <button
                    onClick={() => {
                      setShowCreateForm(false);
                      setNewDashboardName('');
                      setNewDashboardDescription('');
                    }}
                    className="px-3 py-1 bg-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-400 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Share Modal */}
      {shareModalId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-90vw">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Share Dashboard</h3>
              <button
                onClick={() => {
                  setShareModalId(null);
                  setShareUrl('');
                  setCopied(false);
                  setNewDashboardPermissions('edit');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-3">
                Share this dashboard with others using the link below. Anyone with this link can {sharePermissions === 'edit' ? 'edit' : 'view'} the dashboard.
              </p>
              
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Share Permissions</label>
                <select
                  value={sharePermissions}
                  onChange={(e) => setSharePermissions(e.target.value as 'edit' | 'view')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="view">View Only</option>
                  <option value="edit">Can Edit</option>
                </select>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={shareUrl}
                  readOnly
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                />
                <button
                  onClick={copyShareUrl}
                  className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span className="text-sm">{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> This dashboard is now publicly accessible. Anyone with the link can {sharePermissions === 'edit' ? 'edit' : 'view'} it. Share this URL with your team members.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};