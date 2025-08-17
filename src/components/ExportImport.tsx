import React, { useRef } from 'react';
import { Download, Upload, FileText, Image } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import html2canvas from 'html2canvas';

export const ExportImport: React.FC = () => {
  const { getCurrentDashboard, createDashboard, setCurrentDashboard, updateDashboard } = useWorkflowStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const currentDashboard = getCurrentDashboard();

  const exportAsJSON = () => {
    if (!currentDashboard) return;
    
    const exportData = {
      dashboard: {
        name: currentDashboard.name,
        description: currentDashboard.description,
        nodes: currentDashboard.nodes,
        edges: currentDashboard.edges,
        permissions: currentDashboard.permissions
      },
      exportedAt: new Date().toISOString(),
      version: '1.0'
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentDashboard.name.replace(/\s+/g, '_')}_workflow.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportAsPNG = async () => {
    const reactFlowElement = document.querySelector('.react-flow') as HTMLElement;
    if (!reactFlowElement) {
      alert('Canvas not found. Please try again.');
      return;
    }

    try {
      const canvas = await html2canvas(reactFlowElement, {
        backgroundColor: '#f9fafb',
        scale: 2,
        logging: false,
        useCORS: true
      });
      
      const link = document.createElement('a');
      link.download = `${currentDashboard?.name.replace(/\s+/g, '_')}_workflow.png`;
      link.href = canvas.toDataURL();
      link.click();
    } catch (error) {
      console.error('Error generating PNG:', error);
      alert('Error generating PNG. Please try again.');
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importData = JSON.parse(e.target?.result as string);
        
        if (importData.dashboard && importData.version) {
          const dashboard = importData.dashboard;
          
          // Create new dashboard with imported data
          const newDashboardId = `dashboard-${Date.now()}`;
          createDashboard(
            `${dashboard.name} (Imported)`,
            dashboard.description || '',
            dashboard.permissions || 'edit'
          );
          
          // Update the newly created dashboard with imported nodes and edges
          setTimeout(() => {
            updateDashboard(newDashboardId, {
              nodes: dashboard.nodes || [],
              edges: dashboard.edges || []
            });
            setCurrentDashboard(newDashboardId);
          }, 100);
          
          alert('Workflow imported successfully!');
        } else {
          alert('Invalid workflow file format. Please select a valid exported workflow file.');
        }
      } catch (error) {
        console.error('Import error:', error);
        alert('Error importing workflow file. Please check the file format.');
      }
    };
    reader.readAsText(file);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex items-center space-x-2">
      <div className="relative">
        <button
          onClick={exportAsJSON}
          disabled={!currentDashboard}
          className="flex items-center space-x-2 px-3 py-2 text-sm bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          title="Export workflow as JSON file"
        >
          <Download className="w-4 h-4" />
          <span>Export JSON</span>
        </button>
      </div>

      <div className="relative">
        <button
          onClick={exportAsPNG}
          disabled={!currentDashboard}
          className="flex items-center space-x-2 px-3 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          title="Export workflow as PNG image"
        >
          <Image className="w-4 h-4" />
          <span>Export PNG</span>
        </button>
      </div>

      <div className="relative">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleImport}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center space-x-2 px-3 py-2 text-sm bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors"
          title="Import workflow from JSON file"
        >
          <Upload className="w-4 h-4" />
          <span>Import</span>
        </button>
      </div>
    </div>
  );
};