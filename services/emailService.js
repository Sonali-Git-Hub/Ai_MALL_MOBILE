import nodemailer from 'nodemailer';

// Email configuration from environment variables
const EMAIL_CONFIG = {
    service: process.env.EMAIL_SERVICE || 'gmail',
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    password: process.env.EMAIL_PASSWORD || 'your-app-password',
    adminEmail: process.env.ADMIN_EMAIL || 'admin@aimall.com'
};

// Create transporter
const createTransporter = () => {
    try {
        // Validation: Don't create transporter with default/placeholder credentials
        if (EMAIL_CONFIG.user === 'your-email@gmail.com' || EMAIL_CONFIG.password === 'your-app-password') {
            console.warn('[EMAIL SERVICE] Default credentials detected. Email service disabled.');
            return null;
        }

        return nodemailer.createTransport({
            service: EMAIL_CONFIG.service,
            auth: {
                user: EMAIL_CONFIG.user,
                pass: EMAIL_CONFIG.password
            }
        });
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to create transporter:', error);
        return null;
    }
};

// Send email notification to admin when vendor submits ticket
export const sendAdminNotification = async (ticket) => {
    const transporter = createTransporter();
    if (!transporter) {
        console.warn('[EMAIL SERVICE] Transporter not configured, skipping email');
        return { success: false, message: 'Email service not configured' };
    }

    const mailOptions = {
        from: EMAIL_CONFIG.user,
        to: EMAIL_CONFIG.adminEmail,
        subject: `🎫 New Vendor Support Ticket - ${ticket.type}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
                    <h1 style="color: white; margin: 0;">A-Series Admin</h1>
                    <p style="color: #f0f0f0; margin: 5px 0 0 0;">New Support Ticket Received</p>
                </div>
                
                <div style="padding: 30px; background: #f9fafb;">
                    <h2 style="color: #1e293b; margin-top: 0;">Ticket Details</h2>
                    
                    <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                        <p style="margin: 10px 0;"><strong style="color: #64748b;">Ticket ID:</strong> <span style="color: #1e293b;">#${ticket._id.toString().substring(18).toUpperCase()}</span></p>
                        <p style="margin: 10px 0;"><strong style="color: #64748b;">Type:</strong> <span style="color: #1e293b;">${ticket.type}</span></p>
                        <p style="margin: 10px 0;"><strong style="color: #64748b;">User:</strong> <span style="color: #1e293b;">${ticket.userId?.name || ticket.userId || 'Anonymous'}</span></p>
                        <p style="margin: 10px 0;"><strong style="color: #64748b;">Email:</strong> <span style="color: #1e293b;">${ticket.userId?.email || 'No email provided'}</span></p>
                        <p style="margin: 10px 0;"><strong style="color: #64748b;">Status:</strong> <span style="padding: 4px 12px; background: #fef3c7; color: #92400e; border-radius: 20px; font-size: 12px; font-weight: bold;">${ticket.status.toUpperCase()}</span></p>
                    </div>
                    
                    <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                        <h3 style="color: #1e293b; margin-top: 0;">Description:</h3>
                        <p style="color: #475569; line-height: 1.6;">${ticket.description}</p>
                    </div>
                    
                    <div style="text-align: center; margin-top: 30px;">
                        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard/admin" style="display: inline-block; background: #4f46e5; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold;">View in Admin Dashboard</a>
                    </div>
                </div>
                
                <div style="background: #f1f5f9; padding: 15px; border-radius: 0 0 10px 10px; text-align: center; color: #64748b; font-size: 12px;">
                    <p style="margin: 0;">A-Series Platform - Admin Notifications</p>
                    <p style="margin: 5px 0 0 0;">This is an automated notification. Please do not reply to this email.</p>
                </div>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('[EMAIL SERVICE] Admin notification sent successfully');
        return { success: true, message: 'Email sent to admin' };
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to send admin notification:', error);
        return { success: false, message: error.message };
    }
};

// Send reply from admin to vendor
export const sendVendorReply = async (vendorEmail, vendorName, message, ticketId) => {
    const transporter = createTransporter();
    if (!transporter) {
        console.warn('[EMAIL SERVICE] Transporter not configured, skipping email');
        return { success: false, message: 'Email service not configured' };
    }

    const mailOptions = {
        from: EMAIL_CONFIG.user,
        to: vendorEmail,
        subject: `✉️ Reply from A-Series Admin - Ticket #${ticketId.substring(18).toUpperCase()}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
                    <h1 style="color: white; margin: 0;">A-Series</h1>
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
                    
                    <div style="background: #e0e7ff; padding: 15px; border-radius: 8px; border-left: 4px solid #4f46e5;">
                        <p style="margin: 0; color: #3730a3; font-size: 14px;"><strong>Need more help?</strong> Feel free to submit another support ticket from your vendor dashboard.</p>
                    </div>
                </div>
                
                <div style="background: #f1f5f9; padding: 15px; border-radius: 0 0 10px 10px; text-align: center; color: #64748b; font-size: 12px;">
                    <p style="margin: 0;">A-Series Platform</p>
                    <p style="margin: 5px 0 0 0;">Thank you for being a valued vendor!</p>
                </div>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('[EMAIL SERVICE] Vendor reply sent successfully to:', vendorEmail);
        return { success: true, message: 'Email sent to vendor' };
    } catch (error) {
    }
};

// Send notification to vendor when user contacts them
export const sendVendorContactEmail = async ({ vendorEmail, vendorName, userName, userEmail, agentName, subject, message }) => {
    const transporter = createTransporter();
    if (!transporter) {
        console.warn('[EMAIL SERVICE] Transporter not configured, skipping email');
        return { success: false, message: 'Email service not configured' };
    }

    const mailOptions = {
        from: EMAIL_CONFIG.user,
        to: vendorEmail,
        replyTo: userEmail, // Allow vendor to reply directly to user
        subject: `📬 New User Message - ${agentName}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <div style="background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%); padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
                    <h1 style="color: white; margin: 0;">AI-MALL</h1>
                    <p style="color: #f0f0f0; margin: 5px 0 0 0;">New User Message</p>
                </div>
                
                <div style="padding: 30px; background: #f9fafb;">
                    <h2 style="color: #1e293b; margin-top: 0;">Hello ${vendorName},</h2>
                    <p style="color: #475569; margin-bottom: 20px;">A user has contacted you regarding your agent <strong>${agentName}</strong>.</p>
                    
                    <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                        <p style="margin: 10px 0;"><strong style="color: #64748b;">From:</strong> <span style="color: #1e293b;">${userName}</span></p>
                        <p style="margin: 10px 0;"><strong style="color: #64748b;">Email:</strong> <span style="color: #1e293b;">${userEmail}</span></p>
                        <p style="margin: 10px 0;"><strong style="color: #64748b;">Agent:</strong> <span style="color: #1e293b;">${agentName}</span></p>
                        <p style="margin: 10px 0;"><strong style="color: #64748b;">Subject:</strong> <span style="color: #1e293b;">${subject}</span></p>
                    </div>
                    
                    <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                        <h3 style="color: #1e293b; margin-top: 0;">Message:</h3>
                        <p style="color: #475569; line-height: 1.6; white-space: pre-wrap;">${message}</p>
                    </div>
                    
                    <div style="background: #e0e7ff; padding: 15px; border-radius: 8px; border-left: 4px solid #8b5cf6; margin-top: 20px;">
                        <p style="margin: 0; color: #3730a3; font-size: 14px;"><strong>Quick Reply:</strong> Simply reply to this email to respond directly to ${userName}.</p>
                    </div>
                    
                    <div style="text-align: center; margin-top: 30px;">
                        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/vendor/support" style="display: inline-block; background: #8b5cf6; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold;">View in Dashboard</a>
                    </div>
                </div>
                
                <div style="background: #f1f5f9; padding: 15px; border-radius: 0 0 10px 10px; text-align: center; color: #64748b; font-size: 12px;">
                    <p style="margin: 0;">AI-MALL Platform - Vendor Notifications</p>
                    <p style="margin: 5px 0 0 0;">You can manage all messages in your Vendor Dashboard.</p>
                </div>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('[EMAIL SERVICE] Vendor contact notification sent successfully to:', vendorEmail);
        return { success: true, message: 'Email sent to vendor' };
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to send vendor contact notification:', error);
        return { success: false, message: error.message };
    }
};

// Send approval email to vendor
export const sendVendorApprovalEmail = async (vendor) => {
    const transporter = createTransporter();
    if (!transporter) return { success: false, message: 'Email service not configured' };

    const mailOptions = {
        from: EMAIL_CONFIG.user,
        to: vendor.email,
        subject: 'Welcome to AI-MALL - Vendor Account Approved! 🎉',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #10b981;">Congratulations ${vendor.name}!</h2>
                <p style="font-size: 16px;">Your vendor account has been approved.</p>
                
                <div style="background: linear-gradient(135deg, #8b5cf6, #d946ef); padding: 30px; border-radius: 12px; margin: 30px 0; text-align: center;">
                    <h3 style="color: white; margin: 0 0 15px 0;">You can now:</h3>
                    <ul style="color: white; text-align: left; list-style: none; padding: 0;">
                        <li style="margin: 10px 0;">✅ Login to your vendor dashboard</li>
                        <li style="margin: 10px 0;">✅ Create and manage AI agents</li>
                        <li style="margin: 10px 0;">✅ Track revenue and analytics</li>
                        <li style="margin: 10px 0;">✅ Access vendor support</li>
                    </ul>
                </div>
                
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/vendor-login" 
                   style="display: inline-block; background: #8b5cf6; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                    Login to Dashboard
                </a>
                
                <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
                    Welcome to the AI-MALL vendor community!
                </p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        return { success: true };
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to send approval email:', error);
        return { success: false, error };
    }
};

// Send rejection email to vendor
export const sendVendorRejectionEmail = async (vendor, reason) => {
    const transporter = createTransporter();
    if (!transporter) return { success: false, message: 'Email service not configured' };

    const mailOptions = {
        from: EMAIL_CONFIG.user,
        to: vendor.email,
        subject: 'AI-MALL Vendor Application Update',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #6b7280;">Vendor Application Status</h2>
                <p>Dear ${vendor.name},</p>
                <p>Thank you for your interest in becoming an AI-MALL vendor.</p>
                
                <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 20px; margin: 20px 0;">
                    <p style="margin: 0;"><strong>Unfortunately, we cannot approve your application at this time.</strong></p>
                </div>
                
                <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p style="margin: 0;"><strong>Reason:</strong></p>
                    <p style="margin: 10px 0 0 0; color: #374151;">${reason}</p>
                </div>
                
                <p>You may reapply after addressing the concerns mentioned above.</p>
                
                <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
                    If you have any questions, please contact our support team.
                </p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        return { success: true };
    } catch (error) {
        console.error('[EMAIL SERVICE] Failed to send rejection email:', error);
        return { success: false, error };
    }
};
