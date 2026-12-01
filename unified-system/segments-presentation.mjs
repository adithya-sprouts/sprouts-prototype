// Segment identity follows its title, not its membership mode or table position.
// The user explicitly requested emoji identities for this list only.
const TITLE_EMOJI = [
  [/\b(?:qa|test|testing|verification)\b/i, '🧪'],
  [/\b(?:pricing|price|purchase)\b/i, '🏷️'],
  [/\b(?:enterprise|large accounts)\b/i, '🏦'],
  [/\b(?:website|visitors?|web traffic)\b/i, '🌐'],
  [/\b(?:revops|revenue operations)\b/i, '⚙️'],
  [/\b(?:finance|financial|cfo)\b/i, '💰'],
  [/\b(?:high[\s-]?fit|icp|best[\s-]?fit)\b/i, '🎯'],
  [/\b(?:salesforce|crm)\b/i, '☁️'],
  [/\bsingapore\b/i, '🇸🇬'],
  [/\b(?:growth|scale|expansion)\b/i, '🌱'],
  [/\b(?:intent|spikes?|signals?)\b/i, '⚡'],
  [/\b(?:abm|tier\s*1|strategic)\b/i, '🏆'],
  [/\b(?:fintech|banking|payments?)\b/i, '💳'],
  [/\b(?:sales|outreach)\b/i, '🤝'],
  [/\b(?:marketing|demand)\b/i, '📣'],
  [/\b(?:engineering|developers?|technical)\b/i, '🛠️'],
  [/\b(?:customers?|retention)\b/i, '💎'],
];

export function segmentEmoji(title) {
  const normalized = String(title ?? '').normalize('NFKC').replace(/[‐‑–—]/g, '-');
  return TITLE_EMOJI.find(([pattern]) => pattern.test(normalized))?.[1] || '🗂️';
}

// Keep the current context pinned, with active destinations sorted independently.
export function segmentSwitchOptions(segments, currentId, query = '') {
  const needle = query.trim().toLocaleLowerCase();
  return segments.filter(s => s.id !== currentId && !s.archived && s.name.toLocaleLowerCase().includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const STATUS_EMPTY_TITLES = {
  'Not enrolled':'No unenrolled people',
  'No drafts':'No people without drafts',
  'Awaiting approval':'No people awaiting approval',
  'Ready to enroll':'No people ready to enroll',
  'Approved':'No approved people',
  'In another sequence':'No people in another sequence',
  'Approved · held':'No people held for review',
  'Queued':'No queued people',
  'In sequence':'No people in sequence',
  'Engaged':'No engaged people',
  'Replied':'No replies in this view',
  'Meeting booked':'No people with a meeting booked',
  'Bounced':'No bounced contacts',
  'Exited':'No exited people',
  'Queued (demo)':'No people queued in the demo',
  'Paused (demo)':'No people paused in the demo',
};
export function memberResultsEmptyState({status='all',query=''}={}) {
  if (query.trim()) return {
    title:'No people match these filters',
    description:status==='all'?'Try a different name, job title, or department, or clear your search.':`No people match your search with the “${status}” status. Broaden your search or clear the filters.`,
    canClear:true,
  };
  if (status!=='all') return {
    title:STATUS_EMPTY_TITLES[status]||'No people with this status',
    description:'There are no people with this campaign status in the current view. Choose another status or clear the filters to see everyone.',
    canClear:true,
  };
  return {title:'Bring the right people into this segment',description:'Source known contacts from your member accounts, or adjust the people rules to build this audience.',canClear:false};
}

// Describes an empty picker without changing its candidate or membership rules.
export function sourcePeopleEmptyState({ availableCount, knownCount, accountCount }) {
  if (availableCount > 0) return {
    title: 'No people match these filters',
    description: 'Try a broader search, account source, or set of people filters.',
    canClear: true,
  };
  if (!accountCount) return {
    title: 'Start with accounts',
    description: 'Add accounts to this segment first. Their known contacts will appear here when available.',
    canClear: false,
  };
  if (knownCount > 0) return {
    title: 'Everyone available is already here',
    description: `${knownCount === 1 ? 'The known contact' : `All ${knownCount} known contacts`} across ${accountCount === 1 ? 'this account' : `these ${accountCount} accounts`} ${knownCount === 1 ? 'is' : 'are'} already included in this segment.`,
    canClear: false,
  };
  return {
    title: 'No known contacts yet',
    description: `${accountCount === 1 ? 'This account does' : `These ${accountCount} accounts do`} not have known contacts available. They will appear here when contact records are available.`,
    canClear: false,
  };
}
