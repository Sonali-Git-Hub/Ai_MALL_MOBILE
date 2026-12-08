import { apiClient, resolveAssetUrl, resolveUserAvatarUrl } from './apiClient';

/* ---------------- User Profile & Personalization ---------------- */

export interface UserProfileData {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  avatar?: string;
  role?: string;
  personalizations?: {
    saveHistory?: boolean;
    tone?: string;
    language?: string;
    [key: string]: unknown;
  };
}

export async function getUserProfile(): Promise<UserProfileData> {
  const { data } = await apiClient.get<
    UserProfileData | { user?: UserProfileData; data?: UserProfileData }
  >('/user/profile');
  const raw =
    typeof data === 'object' && data !== null && 'user' in data && data.user
      ? data.user
      : typeof data === 'object' && data !== null && 'data' in data && data.data
        ? data.data
        : (data as UserProfileData);
  return {
    ...raw,
    avatar: resolveUserAvatarUrl(raw.avatar) ?? undefined,
  };
}

export async function updateUserProfile(payload: {
  name?: string;
  email?: string;
  avatar?: string;
}): Promise<UserProfileData> {
  const { data } = await apiClient.put<
    UserProfileData | { user?: UserProfileData }
  >('/user/profile', payload);
  return typeof data === 'object' && data !== null && 'user' in data && data.user
    ? data.user
    : (data as UserProfileData);
}

export async function uploadUserAvatar(imageBase64: string): Promise<string> {
  const { data } = await apiClient.post<{ avatar?: string; user?: UserProfileData }>(
    '/user/avatar',
    { imageBase64 }
  );
  const rawAvatar = data.avatar || data.user?.avatar || '';
  return resolveUserAvatarUrl(rawAvatar) || rawAvatar;
}

export async function deleteMyAccount(): Promise<void> {
  await apiClient.delete('/user/me');
}

export async function changeMyPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<string> {
  const { data } = await apiClient.post<{ message?: string }>(
    '/auth/change-password',
    payload
  );
  return data?.message || 'Password updated successfully.';
}

export async function uploadUserFile(file: {
  uri: string;
  name?: string;
  type?: string;
}): Promise<{ url?: string; avatar?: string }> {
  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    name: file.name || 'avatar.jpg',
    type: file.type || 'image/jpeg',
  } as unknown as Blob);

  const { data } = await apiClient.postFormData<{
    url?: string;
    avatar?: string;
    fileUrl?: string;
  }>('/user/upload', formData);

  const rawUrl = data.url || data.avatar || data.fileUrl;
  return {
    url: resolveAssetUrl(rawUrl) || rawUrl,
    avatar: resolveAssetUrl(rawUrl) || rawUrl,
  };
}

export async function updatePersonalizations(
  settings: Record<string, unknown>
): Promise<unknown> {
  const { data } = await apiClient.put('/user/personalizations', settings);
  return data;
}

export async function resetPersonalizations(): Promise<unknown> {
  const { data } = await apiClient.post('/user/personalizations/reset', {});
  return data;
}

/* ---------------- Notifications ---------------- */

export interface BackendNotification {
  _id?: string;
  id?: string;
  title?: string;
  message?: string;
  body?: string;
  category?: string;
  type?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt?: string;
}

export async function getNotifications(): Promise<BackendNotification[]> {
  const { data } = await apiClient.get<
    | BackendNotification[]
    | { notifications?: BackendNotification[]; data?: BackendNotification[] }
  >('/notifications');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.notifications)) return data.notifications;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function markNotificationRead(id: string): Promise<unknown> {
  const { data } = await apiClient.put(
    `/notifications/${encodeURIComponent(id)}/read`,
    {}
  );
  return data;
}

export async function deleteNotification(id: string): Promise<unknown> {
  const { data } = await apiClient.delete(
    `/notifications/${encodeURIComponent(id)}`
  );
  return data;
}

export async function deleteAllNotifications(): Promise<unknown> {
  const { data } = await apiClient.delete('/user/notifications');
  return data;
}

export async function registerPushToken(token: string): Promise<unknown> {
  const { data } = await apiClient.post('/user/push-token', { token });
  return data;
}

export async function unregisterPushToken(token: string): Promise<unknown> {
  const { data } = await apiClient.delete('/user/push-token', { token });
  return data;
}

/* ---------------- Reminders & Personal Tasks ---------------- */

export interface ReminderItem {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  dueDate?: string;
  remindAt?: string;
  completed?: boolean;
  isCompleted?: boolean;
}

export async function getReminders(): Promise<ReminderItem[]> {
  const { data } = await apiClient.get<
    ReminderItem[] | { reminders?: ReminderItem[]; data?: ReminderItem[] }
  >('/reminders');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.reminders)) return data.reminders;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function getUpcomingReminders(): Promise<ReminderItem[]> {
  const { data } = await apiClient.get<
    ReminderItem[] | { reminders?: ReminderItem[]; data?: ReminderItem[] }
  >('/reminders/upcoming');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.reminders)) return data.reminders;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function createReminder(payload: {
  title: string;
  description?: string;
  remindAt?: string;
}): Promise<ReminderItem> {
  const { data } = await apiClient.post<
    ReminderItem | { reminder?: ReminderItem; data?: ReminderItem }
  >('/reminders', payload);
  return typeof data === 'object' && data !== null && 'reminder' in data && data.reminder
    ? data.reminder
    : typeof data === 'object' && data !== null && 'data' in data && data.data
      ? data.data
      : (data as ReminderItem);
}

export async function updateReminder(
  id: string,
  payload: Partial<ReminderItem>
): Promise<ReminderItem> {
  const { data } = await apiClient.put<ReminderItem>(
    `/reminders/${encodeURIComponent(id)}`,
    payload
  );
  return data;
}

export async function completeReminder(id: string): Promise<unknown> {
  const { data } = await apiClient.patch(
    `/reminders/${encodeURIComponent(id)}/complete`,
    {}
  );
  return data;
}

export async function deleteReminder(id: string): Promise<unknown> {
  const { data } = await apiClient.delete(
    `/reminders/${encodeURIComponent(id)}`
  );
  return data;
}

export interface PersonalTaskItem {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  completed?: boolean;
}

export async function getPersonalTasks(): Promise<PersonalTaskItem[]> {
  const { data } = await apiClient.get<
    PersonalTaskItem[] | { tasks?: PersonalTaskItem[]; data?: PersonalTaskItem[] }
  >('/personal-assistant');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.tasks)) return data.tasks;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function createPersonalTask(payload: {
  title: string;
  description?: string;
  priority?: string;
}): Promise<PersonalTaskItem> {
  const { data } = await apiClient.post<
    PersonalTaskItem | { task?: PersonalTaskItem; data?: PersonalTaskItem }
  >('/personal-assistant', payload);
  return typeof data === 'object' && data !== null && 'task' in data && data.task
    ? data.task
    : typeof data === 'object' && data !== null && 'data' in data && data.data
      ? data.data
      : (data as PersonalTaskItem);
}

export async function updatePersonalTask(
  id: string,
  payload: Partial<PersonalTaskItem>
): Promise<PersonalTaskItem> {
  const { data } = await apiClient.put<PersonalTaskItem>(
    `/personal-assistant/${encodeURIComponent(id)}`,
    payload
  );
  return data;
}

export async function deletePersonalTask(id: string): Promise<unknown> {
  const { data } = await apiClient.delete(
    `/personal-assistant/${encodeURIComponent(id)}`
  );
  return data;
}

/* ---------------- Support & Feedback ---------------- */

export const supportApi = {
  async submitTicket(payload: {
    email: string;
    senderName?: string;
    issueType: string;
    subject?: string;
    message: string;
    userId?: string | null;
  }): Promise<unknown> {
    const { data } = await apiClient.post('/support', payload);
    return data;
  },
  async sendSupportChat(payload: {
    message: string;
    sessionId?: string;
  }): Promise<unknown> {
    const { data } = await apiClient.post('/support-chat', payload);
    return data;
  },
  async submitFeedback(payload: {
    rating?: number;
    comment: string;
  }): Promise<unknown> {
    const { data } = await apiClient.post('/feedback', payload);
    return data;
  },
};

