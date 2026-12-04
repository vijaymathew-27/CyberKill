export interface HealthStatus {
  status: string;
  app: string;
  environment: string;
  database: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export async function fetchHealth(): Promise<HealthStatus> {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) {
    throw new Error(`Health check failed (${response.status})`);
  }
  return response.json() as Promise<HealthStatus>;
}
