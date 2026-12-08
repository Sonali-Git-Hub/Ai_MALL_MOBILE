import UserModel from '../models/User.js';

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';

function isValidExpoPushToken(token) {
    return (
        typeof token === 'string' &&
        (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['))
    );
}

/**
 * Dispatches high-priority heads-up push notifications via Expo Push API
 * for one or more newly created Notification documents.
 */
export async function sendExpoPushNotifications(notificationsInput) {
    try {
        const docs = Array.isArray(notificationsInput)
            ? notificationsInput
            : notificationsInput
                ? [notificationsInput]
                : [];
        if (docs.length === 0) return;

        const userIds = Array.from(
            new Set(docs.map((d) => (d?.userId ? String(d.userId) : '')).filter(Boolean))
        );
        if (userIds.length === 0) return;

        const users = await UserModel.find(
            { _id: { $in: userIds }, expoPushTokens: { $exists: true, $ne: [] } },
            'expoPushTokens'
        ).lean();
        if (!users || users.length === 0) return;

        const tokensByUser = new Map();
        for (const u of users) {
            const validTokens = (u.expoPushTokens || []).filter(isValidExpoPushToken);
            if (validTokens.length > 0) {
                tokensByUser.set(String(u._id), validTokens);
            }
        }
        if (tokensByUser.size === 0) return;

        const messages = [];
        for (const doc of docs) {
            const uid = doc?.userId ? String(doc.userId) : '';
            const tokens = tokensByUser.get(uid);
            if (!tokens) continue;

            for (const token of tokens) {
                messages.push({
                    to: token,
                    sound: 'default',
                    title: doc.title || 'AISA Notification',
                    body: doc.message || '',
                    priority: 'high',
                    channelId: 'aimall-alerts',
                    data: {
                        notificationId: doc._id ? String(doc._id) : '',
                        type: doc.type || 'info',
                    },
                });
            }
        }

        if (messages.length === 0) return;

        const invalidTokens = [];
        for (let i = 0; i < messages.length; i += 100) {
            const batch = messages.slice(i, i + 100);
            const res = await fetch(EXPO_PUSH_ENDPOINT, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Accept-encoding': 'gzip, deflate',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(batch),
            });

            if (!res.ok) continue;
            const json = await res.json();
            const tickets = Array.isArray(json?.data) ? json.data : [];
            tickets.forEach((ticket, idx) => {
                if (
                    ticket?.status === 'error' &&
                    ticket?.details?.error === 'DeviceNotRegistered' &&
                    batch[idx]?.to
                ) {
                    invalidTokens.push(batch[idx].to);
                }
            });
        }

        if (invalidTokens.length > 0) {
            await UserModel.updateMany(
                { expoPushTokens: { $in: invalidTokens } },
                { $pull: { expoPushTokens: { $in: invalidTokens } } }
            );
        }
    } catch (err) {
        console.warn('[PushService] Failed to dispatch Expo push:', err?.message || err);
    }
}

