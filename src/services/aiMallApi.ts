import { apiClient, resolveAssetUrl } from './apiClient';

export interface ApiAgent {
  _id: string;
  id?: string;
  slug?: string;
  agentName: string;
  description?: string;
  category?: string;
  platform?: string;
  avatar?: string;
  avatarMeta?: {
    url?: string;
  };
  url?: string;
  status?: string;
  visibility?: string;
  pricing?: {
    type?: string;
    plans?: unknown[];
  };
  access?: {
    redirectUrl?: string;
  };
}

export interface BuyAgentPayload {
  agentId: string;
  plan?: string;
}

export interface ApiResponse<T = unknown> {
  success?: boolean;
  message?: string;
  data?: T;
}

/**
 * Normalizes raw agent records from /agents, /agents/get_my_agents, and /agents/me
 * and resolves relative avatar paths against https://aimall24.com.
 */
export function normalizeAgent(raw: ApiAgent): ApiAgent & { resolvedAvatar: string | null } {
  const avatarSource = raw.avatar || raw.avatarMeta?.url || null;
  return {
    ...raw,
    id: raw.id || raw._id,
    resolvedAvatar: resolveAssetUrl(avatarSource),
  };
}

export type NormalizedAgent = ReturnType<typeof normalizeAgent>;

let cachedAgents: NormalizedAgent[] | null = null;

/**
 * GET /agents — List all marketplace agents (with in-memory cache for instant revisits).
 */
export async function getAgents(forceRefresh = false): Promise<NormalizedAgent[]> {
  if (!forceRefresh && cachedAgents && cachedAgents.length > 0) {
    return cachedAgents;
  }
  const { data } = await apiClient.get<ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }>('/agents');
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.agents)
      ? data.agents
      : Array.isArray(data?.data)
        ? data.data
        : [];
  cachedAgents = list.map(normalizeAgent);
  return cachedAgents;
}

/**
 * POST /agents/buy — Purchase or subscribe to an agent.
 */
export async function buyAgent(payload: BuyAgentPayload): Promise<ApiResponse> {
  const { data } = await apiClient.post<ApiResponse>('/agents/buy', payload);
  return data;
}

/**
 * GET /agents/get_my_agents — Fetch agents owned/subscribed by the current user.
 */
export async function getMyAgents(): Promise<NormalizedAgent[]> {
  const { data } = await apiClient.get<ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }>(
    '/agents/get_my_agents'
  );
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.agents)
      ? data.agents
      : Array.isArray(data?.data)
        ? data.data
        : [];
  return list.map(normalizeAgent);
}

/**
 * GET /agents/me — Fetch user/vendor agents.
 */
export async function getVendorAgents(): Promise<NormalizedAgent[]> {
  const { data } = await apiClient.get<ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }>(
    '/agents/me'
  );
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.agents)
      ? data.agents
      : Array.isArray(data?.data)
        ? data.data
        : [];
  return list.map(normalizeAgent);
}

/**
 * /aibiz — AI Biz endpoints wrapper.
 */
export const aibizApi = {
  async getOverview<T = unknown>(): Promise<T> {
    const { data } = await apiClient.get<T>('/aibiz');
    return data;
  },
  async post<T = unknown, B = Record<string, unknown>>(
    subPath = '',
    body?: B
  ): Promise<T> {
    const cleanPath = subPath
      ? subPath.startsWith('/')
        ? subPath
        : `/${subPath}`
      : '';
    const { data } = await apiClient.post<T>(`/aibiz${cleanPath}`, body);
    return data;
  },
};

export interface ChatApiPayload {
  content: string;
  message?: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  agentId?: string;
}

export interface ChatApiResponse {
  reply?: string;
  response?: string;
  message?: string;
  content?: string;
  answer?: string;
  text?: string;
}

/**
 * POST /chat — Send a prompt to the AI Mall assistant.
 */
export async function sendChatMessage(
  payload: ChatApiPayload
): Promise<string> {
  const { data } = await apiClient.post<ChatApiResponse | string>('/chat', {
    content: payload.content,
    message: payload.message ?? payload.content,
    history: payload.history ?? [],
    ...(payload.agentId ? { agentId: payload.agentId } : {}),
  });

  if (typeof data === 'string') return data;
  return (
    data.reply ||
    data.response ||
    data.answer ||
    data.content ||
    data.message ||
    data.text ||
    'Response received.'
  );
}

