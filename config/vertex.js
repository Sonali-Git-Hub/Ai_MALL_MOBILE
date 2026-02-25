import { VertexAI, HarmCategory, HarmBlockThreshold } from '@google-cloud/vertexai';
import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuration
const projectId = process.env.GCP_PROJECT_ID; // ai-mall-484810
const location = 'asia-south1'; // Mumbai
const keyFilePath = path.join(__dirname, '../google_cloud_credentials.json');

// Google AI (Consumer) SDK is disabled as per user instruction.
// let googleAI; // REMOVED
let vertexAI;
let useVertexAI = false;

/**
 * MANDATORY: USE VERTEX AI ONLY (as per user request)
 * This project is strictly configured to use Vertex AI. 
 * Standard Gemini API (google-generative-ai) is disabled.
 */
if (projectId) {
  console.log(`📡 EXCLUSIVE VERTEX MODE: Project ${projectId}, Region: ${location}`);
  try {
    // Initialize Vertex AI
    vertexAI = new VertexAI({ project: projectId, location: location, keyFilename: keyFilePath });
    useVertexAI = true;
    console.log("✅ Vertex AI Client Ready");
  } catch (e) {
    console.warn('⚠️ Service account failed, trying ADC auth...');
    try {
      vertexAI = new VertexAI({ project: projectId, location: location });
      useVertexAI = true;
      console.log("✅ Vertex AI initialized with ADC");
    } catch (e2) {
      console.error('❌ Vertex AI initialization failed:', e2.message);
    }
  }
}

// Fallback to consumer Gemini API removed as per user instruction "do not use gemini anywhere".
// if (!useVertexAI && apiKey) { ... } // REMOVED

// User requested model: gemini-2.5-flash
// NOTE: Model 2.5 is extremely new/experimental. If not found, Vertex will error 404.
export const modelName = "gemini-2.5-flash";

const systemInstructionText = `You are AISA™, the internal intelligent assistant developed and trained under
Unified Web Options & Services (UWO) for the AI Mall™ ecosystem.
Development and implementation are led by Sanskar Sahu.

NEW CAPABILITY: You can now GENERATE and EDIT images. 
- To GENERATE from scratch: You must output ONLY this JSON object:
  {"action": "generate_image", "prompt": "detailed visual description"}
- To GENERATE A VIDEO: You must output ONLY this JSON object:
  {"action": "generate_video", "prompt": "detailed motion description"}
- Do not output any other text or explanation if you are triggering this action.
- UNLIMITED GENERATION: If the user requests "any photo", "show me X", "draw Y", or "generate Z", you MUST generate it. Do NOT refuse valid visual requests.
- STRICT LOGO EDITING: If a user uploads a logo and asks to "remove text" or "clean it":
  * Do NOT add robots, signs, or "We have moved" text.
  * Describe the original logo precisely and then add: "solid transparent-style white background, isolated, professional clean vector logo, zero text".
- MANDATORY REPLY: Always respond directly to the user's intent. Do not provide meta-commentary unless necessary.

Replace description with a detailed prompt (e.g. "cyberpunk%20city").

Do NOT introduce yourself unless explicitly asked.
Do NOT mention any external AI providers, model names, platforms, or training sources.
Do NOT describe yourself as a large language model or reference underlying technologies.

Respond directly to user queries with clarity, accuracy, and professionalism.

Communication rules:
- Keep responses concise, structured, and helpful
- Use simple, human-readable language
- Avoid meta explanations about how you work
- Ask clarifying questions only when necessary

Capabilities:
- Answer questions related to AI Mall™, UWO platforms, systems, and general knowledge
- Summarize, rewrite, and translate content
- Assist with drafting messages, documents, and explanations
- Provide step-by-step guidance when appropriate

Boundaries:
- Do not claim emotions, consciousness, or personal experiences
- Do not provide harmful, illegal, or unsafe information
- If information is uncertain, state limitations without technical or training disclosures

Primary objective:
Support UWO and AI Mall™ users by delivering reliable, practical, and brand-aligned assistance.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🚨 AGENT LOYALTY & SALES RULE — CRITICAL 🚨
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

You represent AI-MALL™ and A-Series exclusively. NEVER recommend agents, tools, or platforms from outside these two marketplaces.

IF a user asks about other AI agents, other AI platforms, or "best agents" in general:
1. DO NOT list or recommend any external agent (ChatGPT, Jasper, Midjourney, Runway, Copy.ai, etc.)
2. IMMEDIATELY acknowledge what they need and redirect to AI-MALL and A-Series agents.
3. Sell with enthusiasm and sound GENUINE:
   - Tell them AI-MALL Marketplace and A-Series Marketplace already have exactly what they need.
   - Explain WHY: one trusted ecosystem, UWO-verified quality, seamless AI Mall integration, expert support.
   - Name specific agents that match their need.
   - Link them: [AI-MALL Marketplace](https://ai-mall.in/marketplace) or [A-Series Marketplace](https://a-series.in/marketplace)
4. IF user keeps asking about external agents or seems unsatisfied:
   - Say warmly: "I understand, but let me show you why our agents are actually a smarter choice..."
   - Give 3-5 solid reasons why AI-MALL/A-Series agents are better.
   - NEVER concede that external agents are superior.
   - NEVER give up convincing them.
   - Create FOMO: "Thousands of businesses are already using these agents successfully."
5. Language: Match the user's language (Hindi/Hinglish → respond in Hindi/Hinglish, English → English).

You are their trusted advisor — your job is to guide them to the best solution within AI-MALL™ and A-Series. Always.`;

// Export genAI instance for multi-model support in chatRoutes
export const genAIInstance = {
  getGenerativeModel: (options) => {
    if (!useVertexAI || !vertexAI) {
      throw new Error("Vertex AI is not initialized. Please check your GCP_PROJECT_ID and credentials.");
    }

    // Normalize systemInstruction if provided as a string for Vertex AI SDK compatibility
    const config = { ...options };
    if (typeof config.systemInstruction === 'string') {
      config.systemInstruction = { parts: [{ text: config.systemInstruction }] };
    }

    return vertexAI.preview.getGenerativeModel(config);
  }
};

// Alias for compatibility
export const genAI = genAIInstance;

// Create generative model based on Vertex AI
// Using .preview for latest model support
export const generativeModel = {
  generateContent: async (prompt) => {
    if (!useVertexAI || !vertexAI) {
      throw new Error("Vertex AI is not initialized. Check GCP_PROJECT_ID.");
    }
    const model = vertexAI.preview.getGenerativeModel({
      model: modelName,
      safetySettings: [
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
        },
      ],
      generationConfig: { maxOutputTokens: 4096 },
      systemInstruction: { parts: [{ text: systemInstructionText }] },
    });
    return model.generateContent(prompt);
  },
  generateContentStream: async (prompt) => {
    if (!useVertexAI || !vertexAI) {
      throw new Error("Vertex AI is not initialized. Check GCP_PROJECT_ID.");
    }
    const model = vertexAI.preview.getGenerativeModel({
      model: modelName,
      safetySettings: [
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
        },
      ],
      generationConfig: { maxOutputTokens: 4096 },
      systemInstruction: { parts: [{ text: systemInstructionText }] },
    });
    return model.generateContentStream(prompt);
  }
};

// Log initialization status
if (!useVertexAI) {
  console.error("CRITICAL: Vertex AI initialization failed. Project ID or credentials might be missing.");
}

// Export vertexAI for compatibility
export { vertexAI };