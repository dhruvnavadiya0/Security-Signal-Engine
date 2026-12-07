import type {
  HealthResponse,
  ScanReport,
  ScanRequest,
  WorkspaceUploadResponse,
  VerifyPathResponse,
  ArchitectureReport,
} from '../types/schemas';

// Prefer the same origin so the Vite /api proxy works on Windows and the UI
// never depends on localhost resolving to the same address family as Uvicorn.
const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  code?: string;
  detail: string;

  constructor(status: number, message: string, detail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail || message;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  
  const headers = new Headers(options.headers || {});
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Network connection failed';
      throw new ApiError(0, `Cannot connect to the Security Signal Engine backend${API_BASE_URL ? ` (${API_BASE_URL})` : ''}. Ensure 'sse server' is running or configure VITE_API_URL.`, errorMsg);
  }

  if (!response.ok) {
    let errorDetail = response.statusText;
    try {
      const data = await response.json();
      if (typeof data.detail === 'string') {
        errorDetail = data.detail;
      } else if (Array.isArray(data.detail)) {
        errorDetail = data.detail.map((d: { msg?: string }) => d.msg || JSON.stringify(d)).join(', ');
      } else if (data.message) {
        errorDetail = data.message;
      }
    } catch {
      // response was not JSON
    }

    let userFacingMessage = errorDetail;
    if (response.status === 400) {
      userFacingMessage = `TARGET INVALID: ${errorDetail}`;
    } else if (response.status === 404) {
      userFacingMessage = `NOT FOUND: ${errorDetail}`;
    } else if (response.status === 500) {
      userFacingMessage = `ENGINE ERROR: ${errorDetail}`;
    }

    throw new ApiError(response.status, userFacingMessage, errorDetail);
  }

  return response.json() as Promise<T>;
}

export const apiClient = {
  getBaseUrl(): string {
    return API_BASE_URL;
  },

  async getHealth(): Promise<HealthResponse> {
    return request<HealthResponse>('/api/v1/health');
  },

  async inspectArchitecture(target: string): Promise<ArchitectureReport> {
    return request<ArchitectureReport>('/api/v1/architecture', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target }),
    });
  },

  async triggerScan(payload: ScanRequest): Promise<ScanReport> {
    return request<ScanReport>('/api/v1/scan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  },

  async getScan(scanId: string): Promise<ScanReport> {
    return request<ScanReport>(`/api/v1/scan/${encodeURIComponent(scanId)}`);
  },

  getReportPdfUrl(scanId: string): string {
    return `${API_BASE_URL}/api/v1/scan/${encodeURIComponent(scanId)}/report`;
  },

  async downloadReportPdf(scanId: string): Promise<Blob> {
    const url = this.getReportPdfUrl(scanId);
    let res: Response;
    try {
      res = await fetch(url);
    } catch (err) {
      throw new ApiError(0, 'Failed to fetch PDF report', err instanceof Error ? err.message : String(err));
    }

    if (res.status === 202) {
      throw new ApiError(202, 'PDF report is still generating on the backend. Please retry shortly.');
    }

    if (!res.ok) {
      let detail = res.statusText;
      try {
        const body = await res.json();
        detail = body.detail || detail;
      } catch {
        // ignore
      }
      throw new ApiError(res.status, `PDF download failed: ${detail}`, detail);
    }

    return res.blob();
  },

  async uploadWorkspace(file: File): Promise<WorkspaceUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const url = `${API_BASE_URL}/api/v1/workspace/upload`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        body: formData,
      });
    } catch (err) {
      throw new ApiError(0, 'Failed to upload workspace archive', err instanceof Error ? err.message : String(err));
    }

    if (!response.ok) {
      let detail = response.statusText;
      try {
        const data = await response.json();
        detail = data.detail || detail;
      } catch {
        // non json
      }
      throw new ApiError(response.status, `WORKSPACE UPLOAD FAILED: ${detail}`, detail);
    }

    return response.json() as Promise<WorkspaceUploadResponse>;
  },

  async verifyServerPath(path: string): Promise<VerifyPathResponse> {
    return request<VerifyPathResponse>('/api/v1/workspace/verify-path', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ path }),
    });
  },
};
