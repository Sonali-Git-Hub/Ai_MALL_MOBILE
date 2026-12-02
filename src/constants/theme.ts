export const COLORS = {
  bgTop: '#F7F4FF',
  bgMid: '#ECE5FF',
  bgBottom: '#E3DAFF',
  primary: '#4F46E5',
  primaryDark: '#3B2FA3',
  primaryText: '#4338CA',
  pillBg: '#E6DFFF',
  suggestionBg: 'rgba(218, 210, 255, 0.58)',
  suggestionBorder: 'rgba(182, 168, 255, 0.55)',
  white: '#FFFFFF',
  textDark: '#12111A',
  textMuted: '#5C586B',
  textSubtle: '#8D899E',
  borderLight: 'rgba(120, 105, 190, 0.16)',
  drawerBg: '#F9F7FF',
  drawerActiveBg: '#E6DFFF',
};

export const SUGGESTIONS = [
  'Help me write an email',
  'Create a business plan',
  'Explain something simply',
  'Help me solve a problem',
  'Create an image',
];

export type MarketplaceCategory =
  | 'ALL CATEGORY'
  | 'BUSINESS OS'
  | 'DATA & INTELLIGENCE'
  | 'SALES & MARKETING'
  | 'HR & FINANCE'
  | 'DESIGN & CREATIVE'
  | 'MEDICAL & HEALTH AI'
  | 'SOON';

export const MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  'ALL CATEGORY',
  'BUSINESS OS',
  'DATA & INTELLIGENCE',
  'SALES & MARKETING',
  'HR & FINANCE',
  'DESIGN & CREATIVE',
  'MEDICAL & HEALTH AI',
  'SOON',
];

export interface MarketplaceAgent {
  id: string;
  name: string;
  category: Exclude<MarketplaceCategory, 'ALL CATEGORY'>;
  description: string;
  monogram?: string;
  icon?: string;
  badgeBg: string;
  badgeColor: string;
  prompt: string;
}

export const MARKETPLACE_AGENTS: MarketplaceAgent[] = [
  {
    id: 'aisa',
    name: 'AISA™',
    category: 'BUSINESS OS',
    description: 'Your intelligent personal AI assistant for tasks, workflow automation...',
    icon: 'hardware-chip-outline',
    badgeBg: '#EEF2FF',
    badgeColor: '#4F46E5',
    prompt: 'Act as AISA™ and help me automate my daily workflow',
  },
  {
    id: 'aieducation',
    name: 'AIEDUCATION™',
    category: 'BUSINESS OS',
    description: "AIEducation is UWO's smart AI-powered learning and academic...",
    icon: 'school-outline',
    badgeBg: '#0F172A',
    badgeColor: '#38BDF8',
    prompt: 'Act as AIEducation™ and explain a complex topic simply',
  },
  {
    id: 'ai-ads',
    name: 'AI ADS™',
    category: 'SALES & MARKETING',
    description: 'AI-powered advertising and marketing solutions for smart...',
    icon: 'megaphone-outline',
    badgeBg: '#FFF7ED',
    badgeColor: '#EA580C',
    prompt: 'Create a high-converting ad campaign using AI ADS™',
  },
  {
    id: 'monday',
    name: 'MONDAY.COM',
    category: 'BUSINESS OS',
    description: 'monday.com is a visual Work OS and productivity platform...',
    monogram: 'MO',
    badgeBg: '#6366F1',
    badgeColor: '#FFFFFF',
    prompt: 'Create a project workflow board like monday.com',
  },
  {
    id: 'voxai',
    name: 'VOXAI™',
    category: 'DATA & INTELLIGENCE',
    description: 'Neural voice intelligence and real-time analytics engine...',
    monogram: 'VO',
    badgeBg: '#6366F1',
    badgeColor: '#FFFFFF',
    prompt: 'Analyze customer voice insights and summarize key metrics',
  },
  {
    id: 'beacon',
    name: 'BEACON AI',
    category: 'HR & FINANCE',
    description: 'Automated payroll, financial forecasting, and HR ops...',
    monogram: 'BE',
    badgeBg: '#6366F1',
    badgeColor: '#FFFFFF',
    prompt: 'Generate a financial forecast and HR hiring plan',
  },
  {
    id: 'studio-canvas',
    name: 'CANVAS AI',
    category: 'DESIGN & CREATIVE',
    description: 'Generate brand kits, UI concepts, and social creatives...',
    icon: 'color-palette-outline',
    badgeBg: '#FCE7F3',
    badgeColor: '#DB2777',
    prompt: 'Design a modern brand concept and color palette',
  },
  {
    id: 'med-assist',
    name: 'MEDPULSE AI',
    category: 'MEDICAL & HEALTH AI',
    description: 'Clinical knowledge assistant and wellness workflow support...',
    icon: 'medkit-outline',
    badgeBg: '#DCFCE7',
    badgeColor: '#16A34A',
    prompt: 'Summarize medical research notes clearly',
  },
  {
    id: 'quantum-next',
    name: 'NEURAL LABS',
    category: 'SOON',
    description: 'Next-gen autonomous multi-agent pipelines coming soon...',
    icon: 'rocket-outline',
    badgeBg: '#F3E8FF',
    badgeColor: '#7C3AED',
    prompt: 'Preview upcoming Neural Labs capabilities',
  },
];

