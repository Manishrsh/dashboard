import React, { useState } from 'react';
import { Download, FileText, Loader } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { APINode, WorkflowNode, WorkflowEdge } from '../types/workflow';
import jsPDF from 'jspdf';

export const PDFExport: React.FC = () => {
  const { getCurrentDashboard, getCurrentNodes, getCurrentEdges } = useWorkflowStore();
  const [isGenerating, setIsGenerating] = useState(false);

  const dashboard = getCurrentDashboard();
  const nodes = getCurrentNodes();
  const edges = getCurrentEdges();

  const buildFlowSequence = () => {
    const apiNodes = nodes.filter(n => n.type === 'apiNode') as APINode[];
    const textNodes = nodes.filter(n => n.type === 'textNode');
    const shapeNodes = nodes.filter(n => n.type === 'shapeNode');
    
    // Build flow sequence based on connections
    const flowSequence: Array<{
      node: WorkflowNode;
      type: 'api' | 'text' | 'shape';
      position: number;
      connectedTo?: string[];
    }> = [];

    // Start with nodes that have no incoming edges (starting points)
    const startingNodes = nodes.filter(node => 
      !edges.some(edge => edge.target === node.id)
    );

    const visited = new Set<string>();
    const sequence: WorkflowNode[] = [];

    const traverse = (nodeId: string) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);
      
      const node = nodes.find(n => n.id === nodeId);
      if (node) {
        sequence.push(node);
        
        // Find connected nodes
        const connectedEdges = edges.filter(edge => edge.source === nodeId);
        connectedEdges.forEach(edge => traverse(edge.target));
      }
    };

    // Start traversal from starting nodes
    startingNodes.forEach(node => traverse(node.id));

    // Add any remaining unconnected nodes
    nodes.forEach(node => {
      if (!visited.has(node.id)) {
        sequence.push(node);
      }
    });

    return sequence.map((node, index) => ({
      node,
      type: node.type === 'apiNode' ? 'api' as const : 
            node.type === 'textNode' ? 'text' as const : 'shape' as const,
      position: index + 1,
      connectedTo: edges
        .filter(edge => edge.source === node.id)
        .map(edge => nodes.find(n => n.id === edge.target)?.data.name || edge.target)
    }));
  };

  const generatePDF = async () => {
    if (!dashboard) return;

    setIsGenerating(true);

    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      let yPosition = 20;

      // Helper function to add new page if needed
      const checkPageBreak = (requiredHeight: number) => {
        if (yPosition + requiredHeight > pageHeight - 20) {
          pdf.addPage();
          yPosition = 20;
        }
      };

      // Helper function to add text with word wrap
      const addWrappedText = (text: string, x: number, y: number, maxWidth: number, fontSize: number = 10) => {
        pdf.setFontSize(fontSize);
        const lines = pdf.splitTextToSize(text, maxWidth);
        pdf.text(lines, x, y);
        return lines.length * (fontSize * 0.35);
      };

      // Title Page
      pdf.setFontSize(24);
      pdf.setFont('helvetica', 'bold');
      pdf.text('API Workflow Documentation', pageWidth / 2, 40, { align: 'center' });
      
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'normal');
      pdf.text(dashboard.name, pageWidth / 2, 55, { align: 'center' });
      
      if (dashboard.description) {
        pdf.setFontSize(12);
        yPosition = 70;
        yPosition += addWrappedText(dashboard.description, 20, yPosition, pageWidth - 40, 12);
      }

      // Dashboard Info
      yPosition = 90;
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Dashboard Information', 20, yPosition);
      yPosition += 10;

      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Created: ${dashboard.createdAt.toLocaleDateString()}`, 20, yPosition);
      yPosition += 6;
      pdf.text(`Last Updated: ${dashboard.updatedAt.toLocaleDateString()}`, 20, yPosition);
      yPosition += 6;
      pdf.text(`Total Nodes: ${nodes.length}`, 20, yPosition);
      yPosition += 6;
      pdf.text(`API Endpoints: ${nodes.filter(n => n.type === 'apiNode').length}`, 20, yPosition);
      yPosition += 15;

      // Flow Sequence Table
      checkPageBreak(30);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Workflow Flow Sequence', 20, yPosition);
      yPosition += 15;

      const flowSequence = buildFlowSequence();
      
      // Table headers
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'bold');
      pdf.rect(20, yPosition - 5, pageWidth - 40, 8);
      pdf.setFillColor(240, 240, 240);
      pdf.rect(20, yPosition - 5, pageWidth - 40, 8, 'F');
      
      pdf.text('Step', 25, yPosition);
      pdf.text('Node Type', 50, yPosition);
      pdf.text('Name/Content', 85, yPosition);
      pdf.text('Details', 140, yPosition);
      yPosition += 10;

      pdf.setFont('helvetica', 'normal');

      flowSequence.forEach((item, index) => {
        checkPageBreak(25);
        
        const rowHeight = 20;
        pdf.rect(20, yPosition - 5, pageWidth - 40, rowHeight);
        
        // Step number with arrow
        let stepText = `${item.position}`;
        if (index < flowSequence.length - 1) {
          stepText += ' →';
        }
        pdf.text(stepText, 25, yPosition);
        
        // Node type
        const nodeType = item.type.toUpperCase();
        pdf.text(nodeType, 50, yPosition);
        
        // Name/Content
        let nameContent = '';
        if (item.type === 'api') {
          nameContent = (item.node.data as APINode['data']).name;
        } else if (item.type === 'text') {
          nameContent = (item.node.data as any).text.substring(0, 30) + '...';
        } else if (item.type === 'shape') {
          const shapeData = item.node.data as any;
          nameContent = shapeData.text || `${shapeData.shape} shape`;
        }
        
        pdf.text(nameContent, 85, yPosition);
        
        // Details
        let details = '';
        if (item.type === 'api') {
          const apiData = item.node.data as APINode['data'];
          details = `${apiData.method} ${apiData.endpoint}`;
        } else if (item.type === 'text') {
          details = 'Text annotation';
        } else if (item.type === 'shape') {
          const shapeData = item.node.data as any;
          details = `${shapeData.shape} (${shapeData.width}x${shapeData.height})`;
        }
        
        addWrappedText(details, 140, yPosition, 50, 8);
        yPosition += rowHeight + 2;
      });

      // API Endpoints Details
      const apiNodes = nodes.filter(n => n.type === 'apiNode') as APINode[];
      
      if (apiNodes.length > 0) {
        pdf.addPage();
        yPosition = 20;
        
        pdf.setFontSize(16);
        pdf.setFont('helvetica', 'bold');
        pdf.text('API Endpoints Details', 20, yPosition);
        yPosition += 15;

        apiNodes.forEach((node, index) => {
          checkPageBreak(80);
          
          // API Node Header
          pdf.setFontSize(14);
          pdf.setFont('helvetica', 'bold');
          pdf.text(`${index + 1}. ${node.data.name}`, 20, yPosition);
          yPosition += 10;
          
          // Method and Endpoint
          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'bold');
          pdf.text('Method & Endpoint:', 25, yPosition);
          pdf.setFont('helvetica', 'normal');
          pdf.text(`${node.data.method} ${node.data.endpoint}`, 70, yPosition);
          yPosition += 8;
          
          // Description
          if (node.data.details.description) {
            pdf.setFont('helvetica', 'bold');
            pdf.text('Description:', 25, yPosition);
            pdf.setFont('helvetica', 'normal');
            yPosition += 5;
            yPosition += addWrappedText(node.data.details.description, 25, yPosition, pageWidth - 50, 9);
            yPosition += 3;
          }
          
          // Headers
          if (Object.keys(node.data.headers).length > 0) {
            pdf.setFont('helvetica', 'bold');
            pdf.text('Headers:', 25, yPosition);
            yPosition += 5;
            pdf.setFont('helvetica', 'normal');
            Object.entries(node.data.headers).forEach(([key, value]) => {
              pdf.text(`• ${key}: ${value}`, 30, yPosition);
              yPosition += 5;
            });
            yPosition += 3;
          }
          
          // Request Body
          if (node.data.payload && node.data.method !== 'GET') {
            pdf.setFont('helvetica', 'bold');
            pdf.text('Request Body:', 25, yPosition);
            yPosition += 5;
            pdf.setFont('helvetica', 'normal');
            yPosition += addWrappedText(node.data.payload, 25, yPosition, pageWidth - 50, 8);
            yPosition += 3;
          }
          
          // Expected Response
          if (node.data.details.expectedResponse) {
            pdf.setFont('helvetica', 'bold');
            pdf.text('Expected Response:', 25, yPosition);
            yPosition += 5;
            pdf.setFont('helvetica', 'normal');
            yPosition += addWrappedText(node.data.details.expectedResponse, 25, yPosition, pageWidth - 50, 8);
            yPosition += 3;
          }
          
          // Manual Errors
          if (node.data.details.manualErrors.length > 0) {
            pdf.setFont('helvetica', 'bold');
            pdf.text('Known Errors:', 25, yPosition);
            yPosition += 5;
            
            node.data.details.manualErrors.forEach((error) => {
              checkPageBreak(20);
              pdf.setFont('helvetica', 'bold');
              pdf.text(`• ${error.statusCode} - ${error.errorMessage}`, 30, yPosition);
              yPosition += 5;
              pdf.setFont('helvetica', 'normal');
              yPosition += addWrappedText(error.description, 35, yPosition, pageWidth - 70, 8);
              if (error.solution) {
                pdf.setFont('helvetica', 'italic');
                pdf.text('Solution: ', 35, yPosition);
                pdf.setFont('helvetica', 'normal');
                yPosition += addWrappedText(error.solution, 55, yPosition, pageWidth - 90, 8);
              }
              yPosition += 3;
            });
          }
          
          // Tags
          if (node.data.details.tags.length > 0) {
            pdf.setFont('helvetica', 'bold');
            pdf.text('Tags:', 25, yPosition);
            pdf.setFont('helvetica', 'normal');
            pdf.text(node.data.details.tags.join(', '), 45, yPosition);
            yPosition += 8;
          }
          
          // Notes
          if (node.data.details.notes) {
            pdf.setFont('helvetica', 'bold');
            pdf.text('Notes:', 25, yPosition);
            yPosition += 5;
            pdf.setFont('helvetica', 'normal');
            yPosition += addWrappedText(node.data.details.notes, 25, yPosition, pageWidth - 50, 9);
          }
          
          yPosition += 15;
        });
      }

      // Text and Shape Nodes Summary
      const textNodes = nodes.filter(n => n.type === 'textNode');
      const shapeNodes = nodes.filter(n => n.type === 'shapeNode');
      
      if (textNodes.length > 0 || shapeNodes.length > 0) {
        pdf.addPage();
        yPosition = 20;
        
        pdf.setFontSize(16);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Documentation Elements', 20, yPosition);
        yPosition += 15;
        
        if (textNodes.length > 0) {
          pdf.setFontSize(14);
          pdf.text('Text Annotations', 20, yPosition);
          yPosition += 10;
          
          textNodes.forEach((node, index) => {
            checkPageBreak(15);
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'bold');
            pdf.text(`${index + 1}. Text Node`, 25, yPosition);
            yPosition += 5;
            pdf.setFont('helvetica', 'normal');
            yPosition += addWrappedText((node.data as any).text, 25, yPosition, pageWidth - 50, 9);
            yPosition += 8;
          });
        }
        
        if (shapeNodes.length > 0) {
          yPosition += 10;
          pdf.setFontSize(14);
          pdf.setFont('helvetica', 'bold');
          pdf.text('Shape Elements', 20, yPosition);
          yPosition += 10;
          
          shapeNodes.forEach((node, index) => {
            checkPageBreak(15);
            const shapeData = node.data as any;
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'bold');
            pdf.text(`${index + 1}. ${shapeData.shape} Shape`, 25, yPosition);
            yPosition += 5;
            pdf.setFont('helvetica', 'normal');
            if (shapeData.text) {
              pdf.text(`Content: ${shapeData.text}`, 25, yPosition);
              yPosition += 5;
            }
            pdf.text(`Dimensions: ${shapeData.width}x${shapeData.height}`, 25, yPosition);
            yPosition += 8;
          });
        }
      }

      // Footer on each page
      const totalPages = pdf.internal.pages.length - 1;
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'normal');
        pdf.text(
          `Generated on ${new Date().toLocaleDateString()} | Page ${i} of ${totalPages}`,
          pageWidth / 2,
          pageHeight - 10,
          { align: 'center' }
        );
      }

      // Save the PDF
      const fileName = `${dashboard.name.replace(/\s+/g, '_')}_workflow_documentation.pdf`;
      pdf.save(fileName);

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      onClick={generatePDF}
      disabled={!dashboard || isGenerating}
      className="flex items-center space-x-2 px-3 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
    >
      {isGenerating ? (
        <Loader className="w-4 h-4 animate-spin" />
      ) : (
        <FileText className="w-4 h-4" />
      )}
      <span>{isGenerating ? 'Generating...' : 'Export PDF'}</span>
    </button>
  );
};