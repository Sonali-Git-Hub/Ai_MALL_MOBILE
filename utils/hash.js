import crypto from 'crypto';

export function calculateAgentHash(agent) {
  const content = [
    agent.agentName || '',
    agent.description || '',
    agent.category || '',
    agent.prompt || '',
    agent.welcomeMessage || '',
    agent.logoUrl || agent.logo || '',
    agent.bannerUrl || agent.banner || '',
    agent.website || agent.url || '',
    agent.pricingType || (agent.pricing && agent.pricing.type) || 'free',
    agent.planMonthly || '',
    agent.planYearly || '',
    agent.status || 'Live',
    agent.tags || '',
    agent.industry || '',
    agent.version || '1.0.0',
    agent.language || 'en'
  ].map(v => String(v).trim()).join('|');

  return crypto.createHash('sha256').update(content).digest('hex');
}
