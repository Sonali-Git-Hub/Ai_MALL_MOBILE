import { resend } from '../utils/Email.config.js';

// Email configuration from environment variables
const EMAIL_CONFIG = {
    from: `AI MALL <${process.env.EMAIL || 'verification@ai-mall.in'}>`,
    adminEmail: process.env.ADMIN_EMAIL || 'admin@aimall.com'
};

// Send email notification to admin when vendor submits ticket
export const sendAdminNotification = async (ticket) => {
    try {
        await resend.emails.send({
            from: EMAIL_CONFIG.from,
            to: EMAIL_CONFIG.adminEmail,
            subject: `🎫 New Vendor Support Ticket - ${ticket.type}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                    <div style="background: #8b5cf6; padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
                        <h1 style="color: white; margin: 0;">AI Mall Admin</h1>
                        <p style="color: #f0f0f0; margin: 5px 0 0 0;">New Support Ticket Received</p>
                    </div>
                    
                    <div style="padding: 30px; background: #f9fafb;">
                        <h2 style="color: #1e293b; margin-top: 0;">Ticket Details</h2>
                        
                        <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                            <p style="margin: 10px 0;"><strong style="color: #64748b;">Ticket ID:</strong> <span style="color: #1e293b;">#${ticket._id.toString().substring(18).toUpperCase()}</span></p>
                            <p style="margin: 10px 0;"><strong style="color: #64748b;">Type:</strong> <span style="color: #1e293b;">${ticket.type}</span></p>
                            <p style="margin: 10px 0;"><strong style="color: #64748b;">User:</strong> <span style="color: #1e293b;">${ticket.userId?.name || 'Anonymous'}</span></p>
                            <p style="margin: 10px 0;"><strong style="color: #64748b;">Email:</strong> <span style="color: #1e293b;">${ticket.userId?.email || 'No email provided'}</span></p>
                        </div>
                        
                        <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                            <h3 style="color: #1e293b; margin-top: 0;">Description:</h3>
                            <p style="color: #475569; line-height: 1.6;">${ticket.description}</p>
                        </div>
                    </div>
                </div>
            `
        });
        return { success: true };
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to send admin notification:', error);
        return { success: false, message: error.message };
    }
};

// Send reply from admin to vendor
export const sendVendorReply = async (vendorEmail, vendorName, message, ticketId) => {
    try {
        await resend.emails.send({
            from: EMAIL_CONFIG.from,
            to: vendorEmail,
            subject: `✉️ Reply from AI Mall Admin - Ticket #${ticketId.substring(18).toUpperCase()}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                    <div style="background: #8b5cf6; padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
                        <h1 style="color: white; margin: 0;">AI Mall</h1>
                        <p style="color: #f0f0f0; margin: 5px 0 0 0;">Admin Response</p>
                    </div>
                    
                    <div style="padding: 30px; background: #f9fafb;">
                        <h2 style="color: #1e293b; margin-top: 0;">Hello ${vendorName},</h2>
                        <p style="color: #475569; margin-bottom: 20px;">Our admin team has responded to your support ticket.</p>
                        
                        <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                            <p style="margin: 0 0 10px 0;"><strong style="color: #64748b;">Ticket ID:</strong> <span style="color: #1e293b;">#${ticketId.substring(18).toUpperCase()}</span></p>
                            <div style="border-top: 2px solid #e2e8f0; margin: 15px 0; padding-top: 15px;">
                                <h3 style="color: #1e293b; margin-top: 0; font-size: 16px;">Admin's Response:</h3>
                                <p style="color: #1e293b; line-height: 1.6; white-space: pre-wrap;">${message}</p>
                            </div>
                        </div>
                    </div>
                </div>
            `
        });
        return { success: true };
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to send vendor reply:', error);
        return { success: false, message: error.message };
    }
};

// Send notification to vendor when user contacts them
export const sendVendorContactEmail = async ({ vendorEmail, vendorName, userName, userEmail, agentName, subject, message }) => {
    try {
        await resend.emails.send({
            from: EMAIL_CONFIG.from,
            to: vendorEmail,
            reply_to: userEmail,
            subject: `📬 New User Message - ${agentName}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                    <div style="background: #8b5cf6; padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
                        <h1 style="color: white; margin: 0;">AI-MALL</h1>
                        <p style="color: #f0f0f0; margin: 5px 0 0 0;">New User Message</p>
                    </div>
                    
                    <div style="padding: 30px; background: #f9fafb;">
                        <h2 style="color: #1e293b; margin-top: 0;">Hello ${vendorName},</h2>
                        <p style="color: #475569; margin-bottom: 20px;">A user has contacted you regarding your agent <strong>${agentName}</strong>.</p>
                        
                        <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                            <p style="margin: 10px 0;"><strong style="color: #64748b;">From:</strong> <span style="color: #1e293b;">${userName}</span></p>
                            <p style="margin: 10px 0;"><strong style="color: #64748b;">Subject:</strong> <span style="color: #1e293b;">${subject}</span></p>
                        </div>
                        
                        <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                            <h3 style="color: #1e293b; margin-top: 0;">Message:</h3>
                            <p style="color: #475569; line-height: 1.6; white-space: pre-wrap;">${message}</p>
                        </div>
                    </div>
                </div>
            `
        });
        return { success: true };
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to send vendor contact email:', error);
        return { success: false, message: error.message };
    }
};

// Send approval email to vendor
export const sendVendorApprovalEmail = async (vendor) => {
    try {
        await resend.emails.send({
            from: EMAIL_CONFIG.from,
            to: vendor.email,
            subject: 'Vendor Account Approved - AI MALL 🎉',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
                    <div style="text-align: center; margin-bottom: 24px;">
                        <h1 style="color: #8b5cf6;">Congratulations!</h1>
                        <p style="font-size: 18px; color: #475569;">Hello ${vendor.name}, your vendor account has been approved.</p>
                    </div>

                    <div style="background: #f8fafc; padding: 24px; border-radius: 8px; margin-bottom: 24px;">
                        <p style="margin: 0 0 10px 0;"><strong>Account Email:</strong> ${vendor.email}</p>
                        <p style="margin: 0;"><strong>Status:</strong> <span style="color: #10b981; font-weight: bold;">Approved</span></p>
                    </div>

                    <p style="color: #475569; line-height: 1.6;">You can now login to your vendor dashboard to start deploying your AI agents and managing your business on AI MALL.</p>

                    <div style="text-align: center; margin-top: 32px;">
                        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/vendor-login" 
                           style="background: #8b5cf6; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                            Login to Dashboard
                        </a>
                    </div>

                    <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; color: #94a3b8; font-size: 12px;">
                        <p>Welcome to the AI MALL community!</p>
                    </div>
                </div>
            `
        });
        console.log(`✅ Approval email sent to vendor: ${vendor.email}`);
        return { success: true };
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to send approval email:', error);
        return { success: false, error };
    }
};

// Send rejection email to vendor
export const sendVendorRejectionEmail = async (vendor, reason) => {
    try {
        await resend.emails.send({
            from: EMAIL_CONFIG.from,
            to: vendor.email,
            subject: 'Vendor Application Update - AI MALL',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
                    <h2 style="color: #64748b;">Vendor Application Status</h2>
                    <p>Dear ${vendor.name},</p>
                    <p>Thank you for your interest in becoming an AI MALL vendor.</p>
                    
                    <div style="background: #fff1f2; border-left: 4px solid #ef4444; padding: 20px; margin: 24px 0;">
                        <p style="margin: 0; color: #991b1b;"><strong>Unfortunately, we cannot approve your application at this time.</strong></p>
                    </div>
                    
                    <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 24px 0;">
                        <p style="margin: 0; font-weight: bold; color: #1e293b;">Reason for decision:</p>
                        <p style="margin: 10px 0 0 0; color: #475569; line-height: 1.6;">${reason}</p>
                    </div>
                    
                    <p style="color: #475569;">You may re-apply after addressing the points mentioned above.</p>
                    
                    <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; color: #94a3b8; font-size: 12px;">
                        <p>AI MALL Support Team</p>
                    </div>
                </div>
            `
        });
        return { success: true };
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to send rejection email:', error);
        return { success: false, error };
    }
};
