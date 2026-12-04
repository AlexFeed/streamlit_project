import { authFetch, throwApiError } from './apiClient.js';

// Generate a standalone Streamlit project.
//
// Request:
// {
//   schema: object,
//   datasetId: string
// }
//
// Response:
// Blob (zip archive)
export const generateProjectZip = async ({ schema }) => {
    const response = await authFetch('/generate', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            schema,
        }),
    });
    if (!response.ok) {
        await throwApiError(
            response,
            response.status === 404 ? 'Dataset not found' : 'editor.generateFailure'
        );
    }
    return response.blob();
};