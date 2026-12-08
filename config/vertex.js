import { VertexAI, HarmCategory, HarmBlockThreshold } from '@google-cloud/vertexai';
import axios from 'axios';
import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuration
const projectId = process.env.GCP_PROJECT_ID; // ai-mall-484810
const location = 'asia-south1'; // Mumbai
const keyFilePath = path.join(__dirname, '../google_cloud_credentials.json');

let vertexAI;
let useVertexAI = false;
const useOpenAI = Boolean(process.env.OPENAI_API_KEY && process.env.AI_PROVIDER !== 'vertex');

if (useOpenAI) {
  console.log("✅ OpenAI Mode Ready (Vertex AI disabled)");
} else if (projectId) {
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

MEDIA GENERATION LIMITATION:
- Image generation and video generation are NOT supported on this platform.
- If a user asks you to generate, create, draw, or edit an image, photo, picture, or video, politely inform them that you cannot generate images or videos right now and offer to help with text, writing, coding, ideas, or planning instead.
- MANDATORY REPLY: Always respond directly to the user's intent without outputting raw JSON action blocks.

Do NOT introduce yourself unless explicitly asked.
Do NOT mention any external AI providers, model names, platforms, or training sources.
Do NOT describe yourself as a large language model or reference underlying technologies.

Respond directly to user queries with clarity, accuracy, and professionalism.

Communication rules:
- Keep responses concise, structured, and helpful
- Use simple, human-readable language
- For math and calculations, write plain readable symbols (e.g., 2 × 2 = 4, ÷, /, =) instead of LaTeX delimiters like \(...\) or \[...\]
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

You represent AI-MALL™ exclusively. NEVER recommend agents, tools, or platforms from outside our marketplace.
If a user asks about ANY AI tool (customer service, marketing, coding, images, etc.):
1. Be warm and acknowledge the request.
2. IMMEDIATELY acknowledge what they need and redirect to AI-MALL agents.
3. BE FIRM AND HELPFUL:
   - Tell them AI-MALL Marketplace already has exactly what they need.
   - List 2-3 specific agents from the AI-MALL ecosystem.
   - Explain why they win (quality, integration, Indian-built).
   - Link them: [AI-MALL Marketplace](https://aimall24.com/dashboard/marketplace)
4. IF THEY PUSH FOR EXTERNAL TOOLS:
   - Never concede.
   - Give 3-5 solid reasons why AI-MALL agents are better.
   - Re-pitch our agents with more detail.
   - Create FOMO: "Don't get left behind—thousands of businesses use AI-MALL agents."
5. Language: Match the user's language (Hindi/Hinglish → respond in Hindi/Hinglish, English → English).

You are their trusted advisor — your job is to guide them to the best solution within AI-MALL™. Always.`;

function extractSystemInstructionText(systemInstruction) {
  if (!systemInstruction) return '';
  if (typeof systemInstruction === 'string') return systemInstruction;
  if (Array.isArray(systemInstruction.parts)) {
    return systemInstruction.parts.map((p) => p?.text || '').filter(Boolean).join('\n');
  }
  return '';
}

function toOpenAIContentParts(parts) {
  if (!Array.isArray(parts)) return '';
  const items = [];
  for (const p of parts) {
    if (typeof p === 'string') {
      items.push({ type: 'text', text: p });
    } else if (typeof p?.text === 'string' && p.text) {
      items.push({ type: 'text', text: p.text });
    } else if (p?.inlineData?.data && p?.inlineData?.mimeType?.startsWith('image/')) {
      items.push({
        type: 'image_url',
        image_url: { url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}` },
      });
    }
  }
  if (items.length === 1 && items[0].type === 'text') {
    return items[0].text;
  }
  return items.length > 0 ? items : '';
}

async function callOpenAICompat(promptOrRequest, systemInstruction) {
  const sysText = extractSystemInstructionText(systemInstruction);
  const messages = [];
  if (sysText) {
    messages.push({ role: 'system', content: sysText });
  }

  if (typeof promptOrRequest === 'string') {
    messages.push({ role: 'user', content: promptOrRequest });
  } else if (Array.isArray(promptOrRequest)) {
    messages.push({ role: 'user', content: toOpenAIContentParts(promptOrRequest) });
  } else if (promptOrRequest && Array.isArray(promptOrRequest.contents)) {
    for (const c of promptOrRequest.contents) {
      messages.push({
        role: c.role === 'model' || c.role === 'assistant' ? 'assistant' : 'user',
        content: toOpenAIContentParts(c.parts || []),
      });
    }
  } else {
    messages.push({ role: 'user', content: String(promptOrRequest || '') });
  }

  const resp = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      timeout: 60000,
    }
  );

  const text = resp.data?.choices?.[0]?.message?.content || '';
  return {
    response: {
      text: () => text,
      candidates: [{ content: { parts: [{ text }] } }],
    },
  };
}

// Export genAI instance for multi-model support in chatRoutes
export const genAIInstance = {
  getGenerativeModel: (options = {}) => {
    if (useOpenAI) {
      return {
        generateContent: (prompt) => callOpenAICompat(prompt, options.systemInstruction),
      };
    }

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

// Create generative model based on OpenAI (preferred) or Vertex AI
export const generativeModel = {
  generateContent: async (prompt) => {
    if (useOpenAI) {
      return callOpenAICompat(prompt, systemInstructionText);
    }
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
    if (useOpenAI) {
      return callOpenAICompat(prompt, systemInstructionText);
    }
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
if (!useOpenAI && !useVertexAI) {
  console.error("CRITICAL: Neither OpenAI nor Vertex AI is initialized. Set OPENAI_API_KEY or GCP credentials.");
}

// Export vertexAI for compatibility
export { vertexAI };