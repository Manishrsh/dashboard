import { APINode } from '../types/workflow';

export const generateCurlCommand = (nodeData: APINode['data']): string => {
  let curlCommand = `curl -X ${nodeData.method}`;
  
  // Add headers
  Object.entries(nodeData.headers).forEach(([key, value]) => {
    if (value.trim()) {
      curlCommand += ` \\\n  -H "${key}: ${value}"`;
    }
  });
  
  // Add payload for non-GET requests
  if (nodeData.method !== 'GET' && nodeData.payload.trim()) {
    curlCommand += ` \\\n  -d '${nodeData.payload}'`;
  }
  
  // Add URL
  curlCommand += ` \\\n  "${nodeData.endpoint}"`;
  
  return curlCommand;
};