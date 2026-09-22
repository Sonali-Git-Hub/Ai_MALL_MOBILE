const CATEGORY_MAP = {
  // Business
  'business': 'Business',
  'business tools': 'Business',
  'operations': 'Business',
  'company': 'Business',
  'enterprise': 'Business',
  'legal': 'Business',
  'legal & compliance': 'Business',
  'compliance': 'Business',

  // Data & Intelligence
  'data': 'Data & Intelligence',
  'analytics': 'Data & Intelligence',
  'intelligence': 'Data & Intelligence',
  'ai analytics': 'Data & Intelligence',
  'bi': 'Data & Intelligence',
  'research': 'Data & Intelligence',
  'reporting': 'Data & Intelligence',
  'data science': 'Data & Intelligence',

  // Sales & Marketing
  'sales': 'Sales & Marketing',
  'marketing': 'Sales & Marketing',
  'sales & marketing': 'Sales & Marketing',
  'crm': 'Sales & Marketing',
  'lead generation': 'Sales & Marketing',
  'advertising': 'Sales & Marketing',
  'growth': 'Sales & Marketing',
  'seo': 'Sales & Marketing',
  'social media': 'Sales & Marketing',

  // HR & Finance
  'hr': 'HR & Finance',
  'human resources': 'HR & Finance',
  'finance': 'HR & Finance',
  'banking': 'HR & Finance',
  'payroll': 'HR & Finance',
  'accounting': 'HR & Finance',
  'recruitment': 'HR & Finance',
  'hiring': 'HR & Finance',

  // Design & Creative
  'design': 'Design & Creative',
  'creative': 'Design & Creative',
  'ui': 'Design & Creative',
  'ux': 'Design & Creative',
  'graphic design': 'Design & Creative',
  'branding': 'Design & Creative',
  'video': 'Design & Creative',
  'content': 'Design & Creative',
  'image': 'Design & Creative',
  'presentation': 'Design & Creative',

  // Medical
  'medical': 'Medical',
  'healthcare': 'Medical',
  'hospital': 'Medical',
  'health': 'Medical',
  'medical & health': 'Medical',
  'clinic': 'Medical',
  'doctor': 'Medical',
  'pharmacy': 'Medical',

  // Upcoming
  'upcoming': 'Upcoming',
  'coming soon': 'Upcoming',
  'beta': 'Upcoming',
  'preview': 'Upcoming',
  'experimental': 'Upcoming'
};

export function normalizeCategory(cat) {
  if (!cat) return 'Business';
  const clean = String(cat).trim().toLowerCase();

  // 1. Direct exact map check
  if (CATEGORY_MAP[clean]) {
    return CATEGORY_MAP[clean];
  }

  // 2. Partial string matching
  if (clean.includes('business') || clean.includes('operation') || clean.includes('enterprise') || clean.includes('company') || clean.includes('legal') || clean.includes('compliance') || clean.includes('law')) {
    return 'Business';
  }
  if (clean.includes('data') || clean.includes('analytic') || clean.includes('intelligence') || clean.includes('research') || clean.includes('science') || clean.includes('bi')) {
    return 'Data & Intelligence';
  }
  if (clean.includes('sale') || clean.includes('marketing') || clean.includes('advertising') || clean.includes('seo') || clean.includes('social') || clean.includes('lead') || clean.includes('crm')) {
    return 'Sales & Marketing';
  }
  if (clean.includes('hr') || clean.includes('human') || clean.includes('finance') || clean.includes('bank') || clean.includes('pay') || clean.includes('account') || clean.includes('recruit') || clean.includes('hire')) {
    return 'HR & Finance';
  }
  if (clean.includes('design') || clean.includes('creative') || clean.includes('ui') || clean.includes('ux') || clean.includes('graphic') || clean.includes('brand') || clean.includes('video') || clean.includes('content') || clean.includes('image') || clean.includes('presentation') || clean.includes('paint') || clean.includes('draw')) {
    return 'Design & Creative';
  }
  if (clean.includes('medic') || clean.includes('health') || clean.includes('hospital') || clean.includes('clinic') || clean.includes('doctor') || clean.includes('pharm')) {
    return 'Medical';
  }
  if (clean.includes('upcom') || clean.includes('soon') || clean.includes('beta') || clean.includes('prev') || clean.includes('experim')) {
    return 'Upcoming';
  }

  return 'Business'; // Default fallback
}
