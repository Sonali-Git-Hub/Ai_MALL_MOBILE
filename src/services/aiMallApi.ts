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
  plan?: string;
}

export interface ApiResponse<T = unknown> {
  success?: boolean;
  message?: string;
  data?: T;
}

export interface ChatSession {
  _id?: string;
  id?: string;
  sessionId?: string;
  title?: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface ChatMessageRecord {
  _id?: string;
  id?: string;
  role: 'user' | 'assistant';
  content?: string;
  text?: string;
  message?: string;
  createdAt?: string;
}

function extractAgentList(
  data: ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
): NormalizedAgent[] {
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
 * Normalizes raw agent records and resolves relative avatar paths against https://aimall24.com.
 */
export function normalizeAgent(
  raw: ApiAgent
): ApiAgent & { resolvedAvatar: string | null } {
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
 * GET /agents/marketplace — Fetch marketplace agents (with in-memory cache).
 */
export async function getMarketplaceAgents(
  forceRefresh = false
): Promise<NormalizedAgent[]> {
  if (!forceRefresh && cachedAgents && cachedAgents.length > 0) {
    return cachedAgents;
  }
  try {
    const { data } = await apiClient.get<
      ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
    >('/agents/marketplace');
    cachedAgents = extractAgentList(data);
    return cachedAgents;
  } catch {
    const { data } = await apiClient.get<
      ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
    >('/agents');
    cachedAgents = extractAgentList(data);
    return cachedAgents;
  }
}

/**
 * GET /agents — List all marketplace agents.
 */
export async function getAgents(forceRefresh = false): Promise<NormalizedAgent[]> {
  return getMarketplaceAgents(forceRefresh);
}

/**
 * GET /agents/:id or /agents/:id/details — Fetch single agent details.
 */
export async function getAgentDetails(
  id: string,
  authenticated = false
): Promise<NormalizedAgent> {
  const endpoint = authenticated ? `/agents/${id}/details` : `/agents/${id}`;
  const { data } = await apiClient.get<
    ApiAgent | { agent?: ApiAgent; data?: ApiAgent }
  >(endpoint);
  const raw =
    typeof data === 'object' && data !== null && 'agent' in data && data.agent
      ? data.agent
      : typeof data === 'object' && data !== null && 'data' in data && data.data
        ? data.data
        : (data as ApiAgent);
  return normalizeAgent(raw);
}

/**
 * POST /agents/buy/:id — Subscribe to or purchase a free/paid agent.
 */
export async function buyAgent(
  agentId: string,
  payload?: BuyAgentPayload
): Promise<ApiResponse> {
  const { data } = await apiClient.post<ApiResponse>(
    `/agents/buy/${encodeURIComponent(agentId)}`,
    payload ?? {}
  );
  return data;
}

/**
 * GET /agents/me (or POST /agents/get_my_agents fallback) — Fetch user's subscribed/owned agents.
 */
export async function getMyAgents(): Promise<NormalizedAgent[]> {
  try {
    const { data } = await apiClient.get<
      ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
    >('/agents/me');
    return extractAgentList(data);
  } catch {
    const { data } = await apiClient.post<
      ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
    >('/agents/get_my_agents', {});
    return extractAgentList(data);
  }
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

/* ---------------- Chat & Sessions ---------------- */

/**
 * GET /chat — List user/guest chat sessions.
 */
export async function getChatSessions(): Promise<ChatSession[]> {
  const { data } = await apiClient.get<
    ChatSession[] | { sessions?: ChatSession[]; chats?: ChatSession[]; data?: ChatSession[] }
  >('/chat');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.sessions)) return data.sessions;
  if (Array.isArray(data?.chats)) return data.chats;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

/**
 * GET /chat/:sessionId — Load a session's messages.
 */
export async function getChatSessionMessages(sessionId: string): Promise<{
  sessionId: string;
  title?: string;
  messages: ChatMessageRecord[];
}> {
  const { data } = await apiClient.get<{
    _id?: string;
    id?: string;
    title?: string;
    messages?: ChatMessageRecord[];
    data?: { messages?: ChatMessageRecord[]; title?: string };
  }>(`/chat/${encodeURIComponent(sessionId)}`);

  const msgs = Array.isArray(data?.messages)
    ? data.messages
    : Array.isArray(data?.data?.messages)
      ? data.data.messages
      : [];

  return {
    sessionId: data?._id || data?.id || sessionId,
    title: data?.title || data?.data?.title,
    messages: msgs,
  };
}

export interface ChatApiPayload {
  content: string;
  message?: string;
  sessionId?: string | null;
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
  sessionId?: string;
  _id?: string;
  id?: string;
  messageId?: string;
}

/**
 * POST /chat (new session) or POST /chat/:sessionId/message (existing session).
 */
export async function sendChatMessage(
  payload: ChatApiPayload
): Promise<{ reply: string; sessionId?: string; messageId?: string }> {
  const endpoint = payload.sessionId
    ? `/chat/${encodeURIComponent(payload.sessionId)}/message`
    : '/chat';

  const { data } = await apiClient.post<ChatApiResponse | string>(endpoint, {
    content: payload.content,
    message: payload.message ?? payload.content,
    history: payload.history ?? [],
    ...(payload.agentId ? { agentId: payload.agentId } : {}),
  });

  if (typeof data === 'string') {
    return { reply: data, sessionId: payload.sessionId || undefined };
  }

  const reply =
    data.reply ||
    data.response ||
    data.answer ||
    data.content ||
    data.message ||
    data.text ||
    'Response received.';

  return {
    reply,
    sessionId: data.sessionId || data._id || data.id || payload.sessionId || undefined,
    messageId: data.messageId,
  };
}

/**
 * PATCH /chat/:sessionId/title — Rename a chat session.
 */
export async function renameChatSession(
  sessionId: string,
  title: string
): Promise<ApiResponse> {
  const { data } = await apiClient.patch<ApiResponse>(
    `/chat/${encodeURIComponent(sessionId)}/title`,
    { title }
  );
  return data;
}

/**
 * DELETE /chat/:sessionId — Delete an entire chat session.
 */
export async function deleteChatSession(sessionId: string): Promise<ApiResponse> {
  const { data } = await apiClient.delete<ApiResponse>(
    `/chat/${encodeURIComponent(sessionId)}`
  );
  return data;
}

/**
 * DELETE /chat/:sessionId/message/:messageId — Delete a single message.
 */
export async function deleteChatMessage(
  sessionId: string,
  messageId: string
): Promise<ApiResponse> {
  const { data } = await apiClient.delete<ApiResponse>(
    `/chat/${encodeURIComponent(sessionId)}/message/${encodeURIComponent(messageId)}`
  );
  return data;
}

/* ---------------- Multimodal Utility Services ---------------- */

function buildSubEndpoint(base: string, subPath = ''): string {
  if (!subPath) return base;
  return `${base}${subPath.startsWith('/') ? subPath : `/${subPath}`}`;
}

export const voiceApi = {
  async process<T = unknown>(
    body: Record<string, unknown>,
    subPath = ''
  ): Promise<T> {
    const { data } = await apiClient.post<T>(
      buildSubEndpoint('/voice', subPath),
      body
    );
    return data;
  },
};

export const imageApi = {
  async generate<T = unknown>(
    body: Record<string, unknown>,
    subPath = ''
  ): Promise<T> {
    const { data } = await apiClient.post<T>(
      buildSubEndpoint('/image', subPath),
      body
    );
    return data;
  },
};

export const videoApi = {
  async generate<T = unknown>(
    body: Record<string, unknown>,
    subPath = ''
  ): Promise<T> {
    const { data } = await apiClient.post<T>(
      buildSubEndpoint('/video', subPath),
      body
    );
    return data;
  },
};

export const pdfApi = {
  async analyze<T = unknown>(
    body: Record<string, unknown>,
    subPath = ''
  ): Promise<T> {
    const { data } = await apiClient.post<T>(
      buildSubEndpoint('/pdf', subPath),
      body
    );
    return data;
  },
};
