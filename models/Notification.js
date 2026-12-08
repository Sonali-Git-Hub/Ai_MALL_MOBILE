import mongoose from 'mongoose';
import { sendExpoPushNotifications } from '../services/pushService.js';

const notificationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['info', 'success', 'warning', 'error'],
        default: 'info'
    },
    isRead: {
        type: Boolean,
        default: false
    },
    role: {
        type: String,
        enum: ['user', 'vendor', 'admin'],
        default: 'user'
    },
    targetId: {
        type: mongoose.Schema.Types.ObjectId,
        required: false
    }
}, { timestamps: true });

notificationSchema.post('save', function (doc) {
    void sendExpoPushNotifications(doc);
});

notificationSchema.post('insertMany', function (docs) {
    void sendExpoPushNotifications(docs);
});

export default mongoose.model('Notification', notificationSchema);
