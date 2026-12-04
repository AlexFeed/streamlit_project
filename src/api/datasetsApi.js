import { authFetch, throwApiError } from './apiClient.js';
import { getDictionary } from '../shared/translation/index.js';

// Upload a dataset to the backend.
//
// Request:
// multipart/form-data:
// dataset=<csv_file>
//
// Response:
// {
//   datasetId: string,
//   userId: string,
//   name: string,
//   format: "csv" | "tsv" | "excel",
//   delimiter: string | null,
//   sheetName: string | null,
//   fields: string[],
//   fieldTypes: Record<string, "number" | "datetime" | "string" | "boolean">,

//   size: number,
//   createdAt: string
// }
export const uploadDataset = async (payload) => {
    const formData = new FormData();

    if (payload && payload.file) {
        const { file, name, delimiter, encoding, sheetName } = payload;
        formData.append('dataset', file);
        if (name) formData.append('name', name);
        if (delimiter && delimiter !== 'auto') formData.append('delimiter', delimiter);
        if (encoding && encoding !== 'auto') formData.append('encoding', encoding);
        if (sheetName) formData.append('sheetName', sheetName);
    } else {
        const dictionary = getDictionary(
            typeof document !== 'undefined' ? document.documentElement?.lang : undefined
        );
        throw new Error(dictionary['editor.chooseFileError']);
    }

    const response = await authFetch('/datasets/upload', {
        method: 'POST',
        body: formData,
    });

    if (!response.ok) {
        await throwApiError(response, 'editor.datasetUploadFailure');
    }

    return response.json();
};

// Retrieve dataset metadata.
//
// Response:
// {
//   datasetId: string,
//   name: string,
//   fields: string[]
// }
export const getDataset = async (datasetId) => {
    const response = await authFetch(`/datasets/${datasetId}`);

    if (!response.ok) {
        await throwApiError(response, 'editor.datasetPreviewFailure');
    }

    return response.json();
};

// Retrieve a sample of dataset rows and column types for the canvas preview.
//
// Query params:
// limit: number (default = 500, max = 1000)
//
// Response:
// {
//   datasetId: string,
//   fields: string[],
//   fieldTypes: Record<string, "number" | "datetime" | "string" | "boolean">,
//   rows: Record<string, any>[],
//   returnedRows: number,
//   limit: number
// }
export const getDatasetPreview = async (datasetId, limit = 1000) => {
    const response = await authFetch(
        `/datasets/${datasetId}/preview?limit=${limit}`
    );

    if (!response.ok) {
        await throwApiError(response, 'editor.datasetPreviewFailure');
    }

    return response.json();
};

// Delete a dataset.
//
// Response:
// {
//   deleted: true
// }
export const deleteDataset = async (datasetId) => {
    const response = await authFetch(`/datasets/${datasetId}`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        await throwApiError(response, 'editor.datasetDeleteFailure');
    }

    return response.json();
};


// Retrieve sheet names from an Excel file.
//
// Request:
// multipart/form-data:
// file=<excel_file>
//
// Response:
// {
//   sheets: string[]
// }
export const inspectExcelSheets = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await authFetch('/datasets/inspect-sheets', {
        method: 'POST',
        body: formData,
    });
    if (!response.ok) {
        await throwApiError(response, 'editor.inspectSheetsError');
    }
    return response.json();
};

export const createSqlConnection = async (payload) => {
    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            formData.append(key, value);
        }
    });

    const response = await authFetch('/datasets/sql/connections', {
        method: 'POST',
        body: formData,
    });
    if (!response.ok) {
        await throwApiError(response, 'editor.sqlConnectionFailure');
    }
    return response.json();
};

export const previewSqlTable = async (connectionId, selection) => {
    const response = await authFetch(
        `/datasets/sql/connections/${connectionId}/preview`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(selection),
        }
    );
    if (!response.ok) {
        await throwApiError(response, 'editor.sqlTableFailure');
    }
    return response.json();
};

export const createSqlDataset = async (connectionId, selection) => {
    const response = await authFetch(
        `/datasets/sql/connections/${connectionId}/datasets`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(selection),
        }
    );
    if (!response.ok) {
        await throwApiError(response, 'editor.sqlTableFailure');
    }
    return response.json();
};

export const deleteSqlConnection = async (connectionId) => {
    const response = await authFetch(
        `/datasets/sql/connections/${connectionId}`,
        { method: 'DELETE' }
    );
    if (!response.ok && response.status !== 404) {
        await throwApiError(response, 'editor.sqlConnectionCleanupFailure');
    }
};
