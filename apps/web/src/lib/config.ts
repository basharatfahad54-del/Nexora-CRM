export type NavIcon =
  | 'overview' | 'leads' | 'contacts' | 'companies' | 'deals'
  | 'tasks' | 'reports' | 'ai' | 'email'
  | 'integrations' | 'team' | 'audit' | 'settings' | 'notifications' | 'help'
  | 'import' | 'campaign';

export type NavItem = { label: string; href: string; icon: NavIcon; section?: string };

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: 'overview', section: 'Overview' },
  { label: 'Leads', href: '/leads', icon: 'leads', section: 'CRM' },
  { label: 'Contacts', href: '/contacts', icon: 'contacts', section: 'CRM' },
  { label: 'Companies', href: '/companies', icon: 'companies', section: 'CRM' },
  { label: 'Deals', href: '/deals', icon: 'deals', section: 'CRM' },
  { label: 'Smart Import', href: '/imports', icon: 'import', section: 'CRM' },
  { label: 'Tasks', href: '/tasks', icon: 'tasks', section: 'Work' },
  { label: 'Reports', href: '/reports', icon: 'reports', section: 'Insights' },
  { label: 'AI Assistant', href: '/ai', icon: 'ai', section: 'Insights' },
  { label: 'Email', href: '/email', icon: 'email', section: 'Insights' },
  { label: 'Campaigns', href: '/email/campaigns', icon: 'campaign', section: 'Insights' },
  { label: 'Integrations', href: '/integrations', icon: 'integrations', section: 'Admin' },
  { label: 'Team', href: '/team', icon: 'team', section: 'Admin' },
  { label: 'Audit Logs', href: '/audit-logs', icon: 'audit', section: 'Admin' },
  { label: 'Settings', href: '/settings', icon: 'settings', section: 'Admin' },
];
