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

export interface MarketplaceAgent {
  id: string;
  name: string;
  category: 'Writing' | 'Business' | 'Design' | 'Coding';
  description: string;
  icon: string;
  prompt: string;
}

export const MARKETPLACE_AGENTS: MarketplaceAgent[] = [
  {
    id: 'email-pro',
    name: 'Email Writer Pro',
    category: 'Writing',
    description: 'Draft polished professional, sales, or follow-up emails in seconds.',
    icon: 'mail-outline',
    prompt: 'Help me write an email',
  },
  {
    id: 'biz-planner',
    name: 'Business Strategist',
    category: 'Business',
    description: 'Create structured business plans, pitch decks, and market analyses.',
    icon: 'briefcase-outline',
    prompt: 'Create a business plan',
  },
  {
    id: 'simple-tutor',
    name: 'Concept Simplifier',
    category: 'Writing',
    description: 'Break down complex topics into clear, beginner-friendly explanations.',
    icon: 'bulb-outline',
    prompt: 'Explain something simply',
  },
  {
    id: 'problem-solver',
    name: 'Problem Solver AI',
    category: 'Coding',
    description: 'Step-by-step debugging, logic analysis, and practical solutions.',
    icon: 'construct-outline',
    prompt: 'Help me solve a problem',
  },
  {
    id: 'image-studio',
    name: 'Image Studio',
    category: 'Design',
    description: 'Generate creative concepts, logos, and visual art from prompts.',
    icon: 'color-palette-outline',
    prompt: 'Create an image',
  },
  {
    id: 'code-copilot',
    name: 'Mobile Code Copilot',
    category: 'Coding',
    description: 'Build React Native, TypeScript, and API integrations faster.',
    icon: 'code-slash-outline',
    prompt: 'Help me build a mobile feature in React Native',
  },
];

