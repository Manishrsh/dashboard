import React, { useEffect, useState } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';

export const KeyboardShortcuts: React.FC = () => {
  const { addNode, addTextNode, addShapeNode, deleteNode, selectedNode } = useWorkflowStore();
  const [showShortcuts, setShowShortcuts] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Cmd/Ctrl + combinations
      if (e.metaKey || e.ctrlKey) {
        switch (e.key) {
          case 'n':
            e.preventDefault();
            addNode({ x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 });
            break;
          case 't':
            e.preventDefault();
            addTextNode({ x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 });
            break;
          case 's':
            e.preventDefault();
            addShapeNode({ x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 });
            break;
          case '/':
            e.preventDefault();
            setShowShortcuts(true);
            break;
        }
      }

      // Single key shortcuts
      switch (e.key) {
        case 'Delete':
        case 'Backspace':
          if (selectedNode) {
            e.preventDefault();
            deleteNode(selectedNode.id);
          }
          break;
        case 'Escape':
          setShowShortcuts(false);
          break;
        case '?':
          if (e.shiftKey) {
            e.preventDefault();
            setShowShortcuts(true);
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [addNode, addTextNode, addShapeNode, deleteNode, selectedNode]);

  const shortcuts = [
    { key: 'Cmd/Ctrl + N', description: 'Add new API node' },
    { key: 'Cmd/Ctrl + T', description: 'Add new text node' },
    { key: 'Cmd/Ctrl + S', description: 'Add new shape node' },
    { key: 'Delete/Backspace', description: 'Delete selected node' },
    { key: 'Cmd/Ctrl + /', description: 'Show keyboard shortcuts' },
    { key: '? (Shift + /)', description: 'Show keyboard shortcuts' },
    { key: 'Escape', description: 'Close modals/dialogs' },
    { key: 'Space + Drag', description: 'Pan canvas' },
    { key: 'Mouse Wheel', description: 'Zoom in/out' },
  ];

  return (
    <>
      <button
        onClick={() => setShowShortcuts(true)}
        className="flex items-center space-x-2 px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
        title="Keyboard Shortcuts (Cmd/Ctrl + /)"
      >
        <Keyboard className="w-4 h-4" />
        <span>Shortcuts</span>
      </button>

      {showShortcuts && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-96 max-w-90vw">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800">Keyboard Shortcuts</h2>
              <button
                onClick={() => setShowShortcuts(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="space-y-3">
                {shortcuts.map((shortcut, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">{shortcut.description}</span>
                    <kbd className="px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded border border-gray-300 font-mono">
                      {shortcut.key}
                    </kbd>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Tip:</strong> Press <kbd className="px-1 py-0.5 bg-blue-100 rounded text-xs">Cmd/Ctrl + /</kbd> or <kbd className="px-1 py-0.5 bg-blue-100 rounded text-xs">?</kbd> anytime to view shortcuts
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};