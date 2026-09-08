import mongoose from "mongoose";

const VendorSchema = new mongoose.Schema(
    {
        vendorId: { type: String, default: "" },
        vendorName: { type: String, default: "" },
        dashboardUrl: { type: String, default: "" },
        authType: { type: String, default: "" }
    },
    { _id: false }
);

const PricingSchema = new mongoose.Schema(
    {
        type: { type: String, default: "" },
        plans: { type: Array, default: [] }
    },
    { _id: false }
);

const AccessSchema = new mongoose.Schema(
    {
        redirectType: { type: String, default: "" },
        redirectUrl: { type: String, default: "" },
        tokenPayload: { type: Array, default: [] }
    },
    { _id: false }
);

const AvatarSchema = new mongoose.Schema(
    {
        url: {
            type: String,
            default: "/logo/Logo.png"
        },
        storagePath: {
            type: String,
            default: ""
        },
        uploadedAt: {
            type: Date,
            default: null
        }
    },
    { _id: false }
);

const AgentSchema = new mongoose.Schema(
    {
        agentName: {
            type: String,
            required: true,
            trim: true
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        category: {
            type: String,
            required: true,
            default: "general"
        },

        platform: {
            type: String,
            enum: ["AI-MALL", "A-SERIES", "BOTH"],
            default: "AI-MALL"
        },

        avatar: {
            type: AvatarSchema,
            default: () => ({
                url: "/logo/Logo.png",
                storagePath: "",
                uploadedAt: null
            })
        },

        url: {
            type: String,
            default: ""
        },

        playStoreUrl: {
            type: String,
            default: ""
        },

        appStoreUrl: {
            type: String,
            default: ""
        },

        vendor: {
            type: VendorSchema,
            default: {}
        },

        pricing: {
            type: PricingSchema,
            default: {}
        },

        access: {
            type: AccessSchema,
            default: {}
        },

        status: {
            type: String,
            enum: ["Live", "Inactive", "Coming Soon", "active", "inactive"],
            default: "Inactive"
        },

        visibility: {
            type: String,
            enum: ["public", "private"],
            default: "public"
        },

        rating: {
            type: Number,
            default: 0
        },

        usageCount: {
            type: Number,
            default: 0
        },

        // Keep review workflow fields for admin approval system
        reviewStatus: {
            type: String,
            enum: ['Draft', 'Pending Review', 'Approved', 'Rejected'],
            default: 'Draft'
        },

        deletionStatus: {
            type: String,
            enum: ['None', 'Pending'],
            default: 'None'
        },

        rejectionReason: {
            type: String,
            default: ''
        },

        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },

        isDeleted: {
            type: Boolean,
            default: false
        },

        subcategory: {
            type: String,
            default: ""
        },

        logo: {
            type: String,
            default: ""
        },

        banner: {
            type: String,
            default: ""
        },

        prompt: {
            type: String,
            default: ""
        },

        welcomeMessage: {
            type: String,
            default: ""
        },

        knowledgeBaseUrl: {
            type: String,
            default: ""
        },

        website: {
            type: String,
            default: ""
        },

        email: {
            type: String,
            default: ""
        },

        phone: {
            type: String,
            default: ""
        },

        tags: {
            type: Array,
            default: []
        },

        industry: {
            type: String,
            default: ""
        },

        version: {
            type: String,
            default: "1.0.0"
        },

        language: {
            type: String,
            default: "en"
        },

        source: {
            type: String,
            enum: ['manual', 'google_sheet'],
            default: 'manual'
        },

        sheetId: {
            type: String,
            default: ""
        },
        spreadsheetUrl: {
            type: String,
            default: ""
        },
        sheetRowId: {
            type: String,
            default: ""
        },
        lastSyncedAt: {
            type: Date,
            default: null
        },
        lastModifiedHash: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);


export default mongoose.model("Agent", AgentSchema);
