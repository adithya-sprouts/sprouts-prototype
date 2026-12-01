/* Philips Account Intelligence opportunities: QA information architecture. */
(() => {
  if (typeof PAPER_AI === 'undefined' || typeof paperAIPotential !== 'function') return;

  const SOURCES = {
    alturion: { label: 'Philips introduced its Alturion ultrasound system following marketing clearances in the U.S. and Europe.', publisher: 'Philips launches new Alturion ultrasound system with AI workflows · massdevice.com', date: '8 Jul 2026', role: 'Started this', url: 'https://www.massdevice.com/philips-launches-alturion-ultrasound-ai-workflows/' },
    ev14: { label: 'Philips introduced the eV14-2v transvaginal ultrasound transducer for gynecology and early obstetrics after FDA 510(k) clearance and CE marking.', publisher: 'Philips launches eV14-2v transvaginal transducer for OB/GYN imaging | AuntMinnie · auntminnie.com', date: '3 Sept 2026', role: 'Basis', url: 'https://www.auntminnie.com/clinical-news/ultrasound/news/15834060/philips-launches-ev142v-transvaginal-transducer-for-obgyn-imaging' },
    reedsville: { label: 'Philips announced expansion of Reedsville site with an ultrasound transducer production line', publisher: 'Gov Shapiro Secures $1.6 Million Investment from Philips | Commonwealth of Pennsylvania · pa.gov', date: '8 Sept 2026', role: 'Supports', signal: 'Expansion', url: 'https://www.pa.gov/governor/newsroom/2026-press-releases/gov-shapiro-secures--1-6-million-investment-from-philips' },
    strategy: { label: 'The segment-specific strategy involves tailoring choices to different markets and customers and deciding where to compete, how to win and allocate capital.', publisher: 'Philips announces its 2025 Fourth-Quarter and Annual Results | Philips · philips.com', date: '10 Feb 2026', role: 'Supports', url: 'https://www.philips.com/a-w/about/news/archive/corpcomms/news/press/2026/philips-fourth-quarter-results-2025.html' },
    excellence: { label: 'Philips plans to step up commercial and service excellence and translate innovation into impact, scale solutions, and deliver on commitments.', publisher: 'Philips announces its 2025 Fourth-Quarter and Annual Results | Philips · philips.com', date: '10 Feb 2026', role: 'Supports', url: 'https://www.philips.com/a-w/about/news/archive/corpcomms/news/press/2026/philips-fourth-quarter-results-2025.html' },
    ambitions: { label: 'Philips announced its 2030 Impact Ambitions as part of its 2026–2028 strategic plan on February 10, 2026.', publisher: '2025 - Philips annual report ONE document · results.philips.com', date: '10 Feb 2026', role: 'Basis', url: 'https://results.philips.com/app/uploads/2026/04/PhilipsFullAnnualReport2025-English.pdf' },
    wellspan: { label: 'Philips and WellSpan announced a seven-year alliance covering WellSpan’s existing network; its status as a new-market expansion is less clear.', publisher: 'News · fiercehealthcare.com', date: '5 Jun 2026', role: 'Context', url: 'https://www.fiercehealthcare.com/health-tech/wellspan-health-strikes-strategic-partnership-philips-deploy-co-develop-new-healthcare' }
  };
  const EXPANSION_SIGNAL = {
    title: 'Expansion', relation: 'Supports', prompt: 'Has the company announced expansion into new markets, sites or business lines?',
    finding: 'Yes. Philips announced an expansion of its Reedsville, Pennsylvania manufacturing site on September 8, 2026, adding a production line for ultrasound transducers. A June alliance with WellSpan may broaden Philips’s customer presence, but it does not clearly establish entry into a new market. No distinct new business line was established by the cited evidence.',
    evidence: [SOURCES.reedsville, SOURCES.wellspan]
  };
  const PEOPLE = {
    'Gabor Bodo': { role: 'Champion', title: 'Head of Business Development, Strategy and Marketing Ultrasound (International)', level: 'Director', fit: 'High', why: 'Leads international ultrasound business development, strategy and marketing after directing its Asia-Pacific business → coordinating commercial outreach for the new ultrasound products.', reach: 'Not enriched yet: start on LinkedIn, or enrich to get an email. Lead with coordinating commercial outreach for the new ultrasound products, tied to the Alturion introduction (8 Jul 2026).', linkedin: 'https://www.linkedin.com/in/gaborbodomba', email: 'Not enriched yet' },
    'Jeff Cohen': { role: 'Economic Buyer', title: 'Senior Vice President and Global Business Leader Ultrasound', level: 'VP', fit: 'High', why: 'Leads the global ultrasound business after managing its general imaging and women’s health franchise → budget oversight for launch-related prospect outreach.', reach: 'Not enriched yet: start on LinkedIn, or enrich to get an email. Lead with budget oversight for launch-related prospect outreach, tied to the Alturion introduction (8 Jul 2026).', linkedin: 'https://www.linkedin.com/in/jeff-cohen-474449b', email: 'Not enriched yet' },
    'Ravi Sogi': { role: 'Technical Buyer', title: 'Director - Product Security, Privacy, Devsecops', level: 'Director', fit: 'High', why: 'Can review security and privacy requirements for a prospect outreach workflow.', reach: 'Validate data and security requirements before a proposed rollout.', linkedin: 'https://www.linkedin.com/in/ravisogi', email: 'Not enriched yet' },
    'Erik Kash': { role: 'User Buyer', title: 'National Sales Director, Ultrasound', level: 'Director', fit: 'High', why: 'Leads national ultrasound sales and has managed ultrasound market positioning → assessing how sellers use launch-related prospect outreach.', reach: 'Not enriched yet: start on LinkedIn, or enrich to get an email. Lead with assessing how sellers use launch-related prospect outreach, tied to the Alturion introduction (8 Jul 2026).', linkedin: 'https://www.linkedin.com/in/erik-kash-9816ba4a', email: 'Not enriched yet' },
    'Neil Rauh': { role: 'User Buyer', title: 'VP Sales Midwest Ultrasound', level: 'VP', fit: 'Medium', why: 'Represents a regional ultrasound sales team that may benefit from account targeting.', reach: 'Validate regional launch priorities before pitching an outreach motion.', linkedin: 'https://www.linkedin.com/in/neil-rauh-46025415', email: 'Not enriched yet' },
    'Grace Baek': { role: 'Suggested User Buyer', title: 'Senior Digital Marketing Manager, Global Ultrasound', level: 'Manager', fit: 'Medium', why: 'Manages global ultrasound digital marketing after owning digital lifecycle work → assessing tailored prospect messaging for the product introductions.', reach: 'Confirm whether she owns the relevant campaign before adding her to the committee.', email: 'Not enriched yet' },
    'Pedro Andrade': { role: 'Champion', title: 'Head of Commercial Operations (Ad Interim)', level: 'Director', fit: 'High', why: 'Previously led data science, analytics and AI in commercial operations → an internal advocate for identifying high-fit accounts by segment.', reach: 'Not enriched yet: start on LinkedIn, or enrich to get an email. Lead with identifying high-fit accounts by segment, tied to the Alturion introduction (8 Jul 2026).', linkedin: 'https://www.linkedin.com/in/pedro-andrade-ai', email: 'Not enriched yet' },
    'José Gomes': { role: 'Economic Buyer', title: 'Global Head of Commercial Operations, Enterprise Informatics', level: 'Director', fit: 'High', why: 'Owns a global commercial-operations function relevant to account targeting.', reach: 'Validate budget ownership after confirming the operating need with Pedro Andrade.', linkedin: 'https://www.linkedin.com/in/jos%C3%A9-gomes-73544219', email: 'Not enriched yet' },
    'Andrea-Victoria Noelle': { role: 'Economic Buyer', title: 'VP Head of Strategy & Commercial Operational Excellence (IT/AI/Data/Rgm/Analytics)', level: 'VP', fit: 'High', why: 'Leads strategy and commercial operational excellence across data and analytics.', reach: 'Connect the account-targeting proposal to the 2026–2028 growth priorities.', linkedin: 'https://www.linkedin.com/in/dr-andrea-victoria-noelle-662944148', email: 'Not enriched yet' },
    'Ryan Kennedy': { role: 'Technical Buyer', title: 'Vice President and Head of IT North America | Commercial IT Platform', level: 'VP', fit: 'High', why: 'Can evaluate commercial-platform integration and data requirements.', reach: 'Review data flow and platform fit after the commercial use case is validated.', linkedin: 'https://www.linkedin.com/in/ryan-kennedy-9959b1', email: 'Not enriched yet' },
    'Jason Wilson': { role: 'User Buyer', title: 'VP of Commercial Healthcare Informatics & Partnerships', level: 'VP', fit: 'High', why: 'Leads a commercial healthcare function that may use account targeting.', reach: 'Confirm which segments and markets his team is prioritizing.', linkedin: 'https://www.linkedin.com/in/jason-wilson-bb289342', email: 'Not enriched yet' },
    'Ron Jongerius': { role: 'Technical Buyer', title: 'Senior Director, Head of Enterprise Data and Analytic Platforms', level: 'Director', fit: 'High', why: 'Leads enterprise data and analytics platforms, so he can evaluate account data quality and integration requirements.', reach: 'Confirm the data and platform requirements for healthcare-account targeting.', linkedin: 'https://www.linkedin.com/in/ronaldjongerius', email: 'Not enriched yet' },
    'Sevgi Çilengir': { role: 'Technical Buyer', title: 'Head of Marketing Operations & Technology - Healthcare Informatics', level: 'Director', fit: 'High', why: 'Owns marketing operations technology in Healthcare Informatics and may review how targeting lists enter existing workflows.', reach: 'Validate the marketing-system workflow before recommending a data handoff.', linkedin: 'https://www.linkedin.com/in/sevgicilengir', email: 'Not enriched yet' },
    'Ruben Mus': { role: 'User Buyer', title: 'Commercial Excellence Director', level: 'Director', fit: 'High', why: 'Works in commercial excellence and is a potential user of high-fit account lists.', reach: 'Ask how account selection is coordinated across commercial teams.', linkedin: 'https://www.linkedin.com/in/ruben-mus-4059b51', email: 'Not enriched yet' },
    'Ibrahim Elawadi': { role: 'User Buyer', title: 'Global Director, Marketing Analytics for Health Systems', level: 'Director', fit: 'High', why: 'Leads marketing analytics for health systems and can validate segment definitions and account scoring.', reach: 'Review which market and segment criteria his team already uses.', linkedin: 'https://www.linkedin.com/in/ibrahim-m-elawadi', email: 'Not enriched yet' },
    'Lucy Whiting': { role: 'Suggested User Buyer', title: 'Senior Manager, Account Based Marketing and Digital Sales Enablement', level: 'Manager', fit: 'Medium', why: 'Previously managed account-based marketing and now works in digital sales enablement → using high-fit account lists for targeted outreach.', reach: 'Confirm whether the current initiative involves her team.', email: 'Not enriched yet' },
    'Ramy Refaie': { role: 'Suggested User Buyer', title: 'Commercial Operations & Business Excellence Manager Mea', level: 'Manager', fit: 'Medium', why: 'Runs sales operations across 68 countries, including data hygiene and go-to-market alignment → using segmented healthcare-account lists.', reach: 'Confirm whether this regional remit is part of the opportunity.', email: 'Not enriched yet' }
  };
  // Profile fields inspected in QA on 26 Oct 2026. Do not infer missing dates or contact data.
  const QA_PROFILES = {
    'Pedro Andrade': {
      location:'Eindhoven, Noord-Brabant, Netherlands', department:'Revenue Operations', since:'1 Jul 2025',
      about:'Pedro Andrade is Head of Commercial Operations (ad interim) at Philips. Part of the Revenue Operations team.',
      history:[
        {company:'Philips',mark:'PH',roles:[['Head of Commercial Operations (Ad Interim)','Jul 2025 – Present','','Amsterdam, North Holland, Netherlands'],['Global Lead of Data Science, Analytics & AI in Commercial Operations','Dec 2024 – Present','','Amsterdam, North Holland, Netherlands'],['Director of Technology and Innovation','Jan 2022 – Dec 2024','','Eindhoven, North Brabant, Netherlands'],['Senior Software Engineering Manager','Aug 2019 – Dec 2021','','Blumenau, Santa Catarina, Brazil'],['Software Engineering Manager','Aug 2014 – Aug 2019','','Brazil'],['Lead Software Engineer','Feb 2009 – Jul 2014','','Brazil']]},
        {company:'Casa & Video',mark:'CV',roles:[['Senior Software Engineer','Aug 2007 – Jan 2009','','Brazil']]},
        {company:'Prefeitura Municipal De Volta Redonda',mark:'VR',roles:[['Software Engineer','Apr 2004 – Jul 2007','']]}
      ],
      education:[['Master of Business Administration – MBA','Inpg Business School','Business Administration and Management General · 2018–2020'],['Master of Business Administration – MBA','Inpg Business School','People Management with an Emphasis on Organizational Leadership · 2018–2020'],["Bachelor’s Degree",'Universidade Federal Fluminense','Tecnologia Da Informação · 2011–2014']],
      certifications:['SAFe Agilist Certification','ICSI | CNSS Certified Network Security Specialist','EU Medical Device Regulation (MDR) and EU In Vitro Diagnostic Device Regulation','Coach Leader'],
      historyEvents:[{time:'26 Oct 2026',text:'Sprouts added this contact from the Account Intelligence buying committee.'}],
      warmUnavailable:"Your company’s LinkedIn page has not been configured. Introduction paths are not available yet."
    }
  };
  const ROLE_HELP = {
    'Champion':'An insider who advocates for the solution, can reach the Economic Buyer, and has a stake in its success.',
    'Economic Buyer':'The person who can approve the budget and make the final purchase decision.',
    'Technical Buyer':'Evaluates technical requirements, security, integrations and implementation feasibility.',
    'User Buyer':'Represents the people who will use the solution and validates whether it helps their daily work.'
  };
  const OPPORTUNITIES = [
    {
      id: 'ultrasound', title: 'Ultrasound sales: coordinate launch-related prospect outreach', tier: 'Act now', rank: 1,
      need: 'Engage relevant healthcare prospects with tailored following the recent introductions of the eV14-2v transducer and Alturion ultrasound system.',
      team: 'Ultrasound commercial team business · Sales team', department: 'Sales', timing: 'Recent',
      event: 'Philips introduced its Alturion ultrasound system following marketing clearances in the U.S. and Europe.', eventDate: '8 Jul 2026',
      fit: [{ product: 'Outreach', level: 'High', lead: true, job: 'Coordinates tailored prospect outreach across email, social, text, and phone.', why: 'The offering directly coordinates multichannel prospect outreach, and the recent ultrasound introductions create a concrete reason for that outreach.' },
        { product: 'Discover', level: 'Medium', job: 'Creates targeted account lists for the ultrasound commercial team.', why: 'Targeted account lists can help identify relevant prospects for the new products, but the offering does not execute outreach.' }],
      move: 'Map relevant healthcare prospects and coordinate tailored multichannel outreach around both product introductions.',
      nextStep: 'Next step: reach out to Gabor Bodo (Champion), then Jeff Cohen (Economic Buyer), about Outreach.',
      whyTier: 'Why Act now: high fit and a recent, verified event. Alturion’s introduction on 8 Jul 2026 gives the ultrasound commercial team a concrete launch to support with tailored prospect outreach.',
      history: ['26 Oct 2026 · Found · Act now'],
      evidence: [SOURCES.alturion, SOURCES.ev14], signal: null, priorities: [],
      people: ['Gabor Bodo', 'Jeff Cohen', 'Ravi Sogi', 'Erik Kash', 'Neil Rauh'], suggested: ['Grace Baek'], first: ['Gabor Bodo', 'Jeff Cohen', 'Erik Kash'],
      firstNotes: { 'Gabor Bodo': 'Champion · strong persona fit', 'Jeff Cohen': 'Economic Buyer · strong persona fit', 'Erik Kash': 'User Buyer · new in role this year · strong persona fit' }
    },
    {
      id: 'commercial', outreachPeople: ['Pedro Andrade', 'José Gomes', 'Andrea-Victoria Noelle', 'Ryan Kennedy', 'Jason Wilson'], title: 'Commercial operations: identify high-fit healthcare accounts', tier: 'Investigate', rank: 2,
      prioritySummary: 'Find target healthcare accounts by segment and market.',
      need: 'Identify high-fit healthcare accounts by segment and market to execute the 2026–2028 growth strategy and scale innovations.',
      team: 'Healthcare commercial teams business · Commercial operations team', department: 'Commercial operations', timing: 'Recent',
      event: 'Philips introduced its Alturion ultrasound system following marketing clearances in the U.S. and Europe.', eventDate: '8 Jul 2026',
      fit: [{ product: 'Discover', level: 'Medium', lead: true, job: 'Analyzes ideal customer profiles and identifies accounts for segment-based targeting.', why: 'Account discovery fits the need to identify high-fit accounts, but the cited trigger is a strategic priority rather than a dedicated targeting-programme launch.' }],
      move: 'Assess whether account filters can reflect Philips’s segment and market priorities.',
      nextStep: 'Next step: reach out to Pedro Andrade (Champion), then José Gomes (Economic Buyer), about Discover.',
      whyTier: 'Why Investigate: medium fit with a recent event. Alturion’s introduction on 8 Jul 2026 creates the need to identify high-fit accounts for healthcare commercial teams to target as the innovation scales.',
      history: ['26 Oct 2026 · Text updated', '26 Oct 2026 · Tier changed · Monitor → Investigate', '26 Oct 2026 · Found · Monitor'],
      evidence: [SOURCES.alturion, SOURCES.reedsville, SOURCES.strategy, SOURCES.excellence, SOURCES.ambitions], signal: EXPANSION_SIGNAL,
      priorities: [{ rank: 1, title: 'Drive profitable growth and sustainable value', status: 'Related' }, { rank: 2, title: 'Tailor strategy and capital allocation by segment', status: 'Related' }, { rank: 4, title: 'Strengthen execution, quality and customer service', status: 'Related' }, { rank: 5, title: 'Deliver the 2030 Impact Ambitions', status: 'Basis' }],
      people: ['Pedro Andrade', 'José Gomes', 'Andrea-Victoria Noelle', 'Ryan Kennedy', 'Jason Wilson', 'Ron Jongerius', 'Sevgi Çilengir', 'Ruben Mus', 'Ibrahim Elawadi'], suggested: ['Ramy Refaie', 'Lucy Whiting'], first: ['Pedro Andrade', 'José Gomes', 'Andrea-Victoria Noelle'],
      firstNotes: { 'Pedro Andrade': 'Champion · strong persona fit', 'José Gomes': 'Economic Buyer · new in role this year · strong persona fit', 'Andrea-Victoria Noelle': 'Economic Buyer · new in role this year · strong persona fit' }
    }
  ];
  // The Company profile's existing opportunity ideas have their own reviewable records.
  // The parent priority supplies context. The suggested plays do not assert deal or contact evidence.
  const IDEA_BRIEFS = {
    'Unified Data Layer': ['Data Intelligence / MCP', 'Give commercial teams a consistent view of account, CRM, and campaign data.', 'Evaluate a shared account view across existing sources.', 'Inventory where account and campaign data lives, then test one workflow with a small group of records.', 'Bring CRM, account, and campaign data together.'],
    'Agent Automation': ['Agents', 'Reduce repetitive handoffs as the GTM team consolidates its tools.', 'Assess which repeatable steps could run in an agent workflow.', 'Pick a recurring handoff and measure the time spent on it before testing automation.', 'Automate routine handoffs between teams.'],
    'CRM Hygiene': ['Enrich', 'Keep account and contact records accurate as the team moves to fewer tools.', 'Test whether enrichment can help resolve missing or outdated fields.', 'Use a sample export to identify the fields and duplicate patterns that create the most manual work.', 'Fill gaps and refresh outdated CRM records.'],
    'ICP Expansion': ['Discover', 'Identify which US mid-market segments match Philips’s commercial priorities.', 'Build and compare account lists against agreed industry, size, and geography criteria.', 'Agree on a narrow US segment and ask the sales team to review a sample of matched accounts.', 'Find new US segments that fit Philips.'],
    'Signal-based Outbound': ['Outreach', 'Help sellers act on account signals with relevant outbound messaging.', 'Test a targeted sequence tied to a specific account signal.', 'Choose one signal and ask the team how it would decide which accounts merit outreach.', 'Use account signals to time outreach.'],
    'Contact Enrichment': ['Enrich', 'Fill missing contact fields while respecting the rules for enterprise data use.', 'Compare record completeness and source attribution on an approved sample.', 'Agree with data governance on allowed fields, sources, and retention before testing enrichment.', 'Fill missing contact details from approved sources.'],
    'CRM Deduplication': ['Enrich', 'Reduce duplicate account and contact records without losing ownership or history.', 'Evaluate additional identity fields that could improve the team’s duplicate review.', 'Review a duplicate sample and agree which fields should determine a match.', 'Merge repeat records without losing history.'],
    'Security Review Automation': ['', 'Reduce the manual work involved in reviewing vendor data flows and permissions.', '', 'List the checks that are repeatable and confirm where Security needs to keep manual approval.', 'Streamline checks on vendor data access.'],
    'Visitor Intelligence': ['Intent', 'Understand which accounts engage with key first-party experiences.', 'Evaluate account-level visitor insights within existing consent requirements.', 'Choose a consented web property and agree which visitor activity would help the commercial team.', 'See which accounts engage on Philips websites.'],
    'Conversion Measurement': ['', 'Connect digital engagement to the conversion events the marketing team tracks.', '', 'Document the main conversion events and confirm where the team loses attribution today.', 'Connect engagement to conversion events.'],
    'AI SDR Enablement': ['Outreach', 'Help sales development teams spend less time preparing prospect outreach.', 'Evaluate how campaign setup and account context could reduce manual preparation.', 'Walk through one SDR’s current process and identify the task worth piloting first.', 'Cut the time reps spend preparing outreach.'],
    'Workflow Orchestration': ['Agents', 'Reduce manual transfers between account research and seller follow-up.', 'Evaluate an agent workflow for one repeatable team handoff.', 'Map the handoff, the systems involved, and where a person needs to review the output.', 'Connect account research to seller follow-up.'],
    'Revenue Analytics': ['', 'Give regional teams a consistent view of account and pipeline performance.', '', 'Ask Revenue Operations which metrics diverge most between regions and agree on a common definition.', 'Compare pipeline performance across regions.'],
    'Forecast Data Quality': ['', 'Reduce missing or inconsistent pipeline fields that make forecasts difficult to reconcile.', '', 'Compare regional forecast inputs and isolate the fields that generate the most manual corrections.', 'Standardize the fields that feed forecasts.']
  };
  const priorityIdeas = (typeof PAI_COMPANY_PRIORITIES === 'undefined' ? [] : PAI_COMPANY_PRIORITIES).flatMap(priority =>
    priority.opportunities.flatMap(title => {
      const brief = IDEA_BRIEFS[title];
      if (!brief) return [];
      const [product, need, job, move, summary] = brief;
      return [{
        id: 'priority-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        title, tier: 'Suggested', priorityContext: priority, need, move, summary,
        people: [], first: [], fit: product ? [{product, job}] : []
      }];
    })
  );
  const findOpportunity = id => OPPORTUNITIES.find(item => item.id === id) || priorityIdeas.find(item => item.id === id);
  const FILTER_DEFAULTS = { query: '', tier: 'All', product: 'All', fit: 'All', started: 'All', timing: 'All', department: 'All', evidence: [], confidence: [], committee: [], match: 'any', sort: 'Rank' };
  const FILTERS = {...FILTER_DEFAULTS};
  const LIST = { rail:false, railQuery:'', saved:[], removed: new Set(), lastRemoved: null };
  const MENU = {sort:['Rank','Newest','Best fit']};
  const FILTER_GROUPS = [
    ['product','Product',[['Discover',2],['Outreach',1],['Enrich',0],['Intent',0],['Predict',0],['Sprouts Data Intelligence/MCP',0]]],
    ['fit','Fit',[['High',1],['Medium',2],['Low',0]]],
    ['started','Started by',[['Signal',0],['Strategic priority',0],['Company event',2],['Company fact',0],['Hiring',0]]],
    ['timing','Timing',[['Recent',2],['Ongoing need',0]]],
    ['department','Department',[['Commercial operations',1],['Sales',1]]],
    ['evidence','Evidence',[['Backed by a What matters signal',0],['Linked to a strategic priority',1]]],
    ['confidence','Confidence',[['High confidence',2],['Medium confidence',0],['Low confidence',0]]],
    ['committee','Buying committee',[['All roles filled',2],['Has gaps',0]]]
  ];
  const selections = key => Array.isArray(FILTERS[key]) ? FILTERS[key] : FILTERS[key] === 'All' ? [] : [FILTERS[key]];
  const accepts = (key,value) => !selections(key).length || selections(key).includes(value);
  const filterCount = () => FILTER_GROUPS.reduce((n,[key])=>n+selections(key).length,0)+(FILTERS.match==='lead'?1:0);
  const label = value => esc(String(value));
  /* Lucide SVGs from installed lucide-react.
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

  */
  const LUCIDE_ICONS = {
"user":'<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="5"/>',
"folder":'<path d="M20 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2Z"/>',
"chevU":'<path d="m18 15-6-6-6 6"/>',
"expand":'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
"trash":'<path d="M3 6h18M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M10 10v7M14 10v7"/>',

"phone":'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.33 1.84.56 2.8.69A2 2 0 0 1 22 16.92z"/>',
"graduation":'<path d="m2 10 10-5 10 5-10 5-10-5Z"/><path d="M6 12v5c3 3 9 3 12 0v-5M22 10v6"/>',
"mapPin":'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',

"chevR":'<path d="m9 18 6-6-6-6"></path>',
"plus":"<path d=\"M5 12h14\"></path><path d=\"M12 5v14\"></path>",
"bookmark":"<path d=\"m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\"></path>",
"list":"<path d=\"M3 5h.01\"></path><path d=\"M3 12h.01\"></path><path d=\"M3 19h.01\"></path><path d=\"M8 5h13\"></path><path d=\"M8 12h13\"></path><path d=\"M8 19h13\"></path>",
"grid":"<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"></rect><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"></rect><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"></rect><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"></rect>",
"filter":"<path d=\"M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z\"></path>",
"sort":"<path d=\"m3 16 4 4 4-4\"></path><path d=\"M7 20V4\"></path><path d=\"m21 8-4-4-4 4\"></path><path d=\"M17 4v16\"></path>",
"dots":"<circle cx=\"12\" cy=\"12\" r=\"1\"></circle><circle cx=\"19\" cy=\"12\" r=\"1\"></circle><circle cx=\"5\" cy=\"12\" r=\"1\"></circle>",

"circleCheck":"<circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"m16 9-5.5 5.5L8 12\"></path>",
"Newspaper":"<path d=\"M15 18h-5\"></path><path d=\"M18 14h-8\"></path><path d=\"M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2\"></path><rect width=\"8\" height=\"4\" x=\"10\" y=\"6\" rx=\"1\"></rect>",
"Landmark":"<path d=\"M10 18v-7\"></path><path d=\"M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z\"></path><path d=\"M14 18v-7\"></path><path d=\"M18 18v-7\"></path><path d=\"M3 22h18\"></path><path d=\"M6 18v-7\"></path>",
"FileText":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"></path><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"></path><path d=\"M10 9H8\"></path><path d=\"M16 13H8\"></path><path d=\"M16 17H8\"></path>",
"Building2":"<path d=\"M10 12h4\"></path><path d=\"M10 8h4\"></path><path d=\"M14 21v-3a2 2 0 0 0-4 0v3\"></path><path d=\"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2\"></path><path d=\"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16\"></path>",
  "cal": "<path d=\"M8 2v3\"></path><path d=\"M16 2v3\"></path><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"></rect><path d=\"M3 9h18\"></path><path d=\"M8 13h.01\"></path><path d=\"M12 13h.01\"></path><path d=\"M16 13h.01\"></path><path d=\"M8 17h.01\"></path><path d=\"M12 17h.01\"></path><path d=\"M16 17h.01\"></path>",
  "users": "<path d=\"M18 21a8 8 0 0 0-16 0\"></path><circle cx=\"10\" cy=\"8\" r=\"5\"></circle><path d=\"M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3\"></path>",
  "arrowR": "<path d=\"M5 12h14\"></path><path d=\"m12 5 7 7-7 7\"></path>",
  "arrowL": "<path d=\"m12 19-7-7 7-7\"></path><path d=\"M19 12H5\"></path>",
  "chevD": "<path d=\"m6 9 6 6 6-6\"></path>",
  "check": "<path d=\"M20 6 9 17l-5-5\"></path>",
  "link": "<path d=\"M9 17H7A5 5 0 0 1 7 7h2\"></path><path d=\"M15 7h2a5 5 0 1 1 0 10h-2\"></path><line x1=\"8\" x2=\"16\" y1=\"12\" y2=\"12\"></line>",
  "radar": "<path d=\"M19.07 4.93A10 10 0 0 0 6.99 3.34\"></path><path d=\"M4 6h.01\"></path><path d=\"M2.29 9.62A10 10 0 1 0 21.31 8.35\"></path><path d=\"M16.24 7.76A6 6 0 1 0 8.23 16.67\"></path><path d=\"M12 18h.01\"></path><path d=\"M17.99 11.66A6 6 0 0 1 15.77 16.67\"></path><circle cx=\"12\" cy=\"12\" r=\"2\"></circle><path d=\"m13.41 10.59 5.66-5.66\"></path>",
  "target": "<circle cx=\"12\" cy=\"12\" r=\"10\"></circle><circle cx=\"12\" cy=\"12\" r=\"6\"></circle><circle cx=\"12\" cy=\"12\" r=\"2\"></circle>",
  "send": "<path d=\"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z\"></path><path d=\"m21.854 2.147-10.94 10.939\"></path>",
  "tag": "<path d=\"M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z\"></path><circle cx=\"7.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"></circle>",
  "route": "<circle cx=\"6\" cy=\"19\" r=\"3\"></circle><path d=\"M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15\"></path><circle cx=\"18\" cy=\"5\" r=\"3\"></circle>",
  "pulse": "<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\"></path>",
  "trend": "<path d=\"M16 7h6v6\"></path><path d=\"m22 7-8.5 8.5-5-5L2 17\"></path>",
  "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"M12 6v6h4\"></path>",
  "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"M12 16v-4\"></path><path d=\"M12 8h.01\"></path>",
  "mail": "<path d=\"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7\"></path><rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"></rect>",
  "external": "<path d=\"M15 3h6v6\"></path><path d=\"M10 14 21 3\"></path><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"></path>",
  "refresh": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"></path><path d=\"M21 3v5h-5\"></path><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"></path><path d=\"M8 16H3v5\"></path>",
  "search": "<path d=\"m21 21-4.34-4.34\"></path><circle cx=\"11\" cy=\"11\" r=\"8\"></circle>",
  "sparkle": "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"></path><path d=\"M20 2v4\"></path><path d=\"M22 4h-4\"></path><circle cx=\"4\" cy=\"20\" r=\"2\"></circle>",
  "x": "<path d=\"M18 6 6 18\"></path><path d=\"m6 6 12 12\"></path>"
};
  const icon = (name, size = 'sm') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="ic lucide ${size}" aria-hidden="true" focusable="false">${LUCIDE_ICONS[name] || ''}</svg>`;
  const tone = tier => tier === 'Act now' ? 'urgent' : tier === 'Suggested' ? 'quiet' : 'review';
  const fitTone = value => value === 'High' ? 'high' : 'medium';
  const filtered = () => {
    const q = FILTERS.query.trim().toLowerCase();
    const found = OPPORTUNITIES.filter(o => {
      const fits=o.fit.filter(f=>FILTERS.match!=='lead'||f.lead);
      return !LIST.removed.has(o.id) && (!q || [o.title,o.need,o.team,o.event,o.move].join(' ').toLowerCase().includes(q)) &&
        (FILTERS.tier==='All'||o.tier===FILTERS.tier) && fits.some(f=>accepts('product',f.product)&&accepts('fit',f.level)) &&
        accepts('started','Company event') && accepts('timing',o.timing) && accepts('department',o.department) &&
        accepts('confidence','High confidence') && accepts('committee','All roles filled') &&
        selections('evidence').every(e=>e==='Linked to a strategic priority' && o.priorities.length>0);
    });
    if(FILTERS.sort==='Name')found.sort((a,b)=>a.title.localeCompare(b.title));
    else if(FILTERS.sort==='Best fit')found.sort((a,b)=>Number(b.fit.some(f=>f.level==='High'))-Number(a.fit.some(f=>f.level==='High'))||a.rank-b.rank);
    else found.sort((a,b)=>a.rank-b.rank); // Both QA records were found on 26 Oct 2026; rank breaks the Newest tie.
    return found;
  };
  const committeePreview = o => ['Champion','Economic Buyer','Technical Buyer','User Buyer'].map(role=>o.people.find(name=>PEOPLE[name].role===role)).filter(Boolean);
  const row = o => `<article class="or-list-row"><header class="or-record-header"><span class="or-list-rank">${o.rank}</span><button class="or-title" type="button" onclick="OpportunityReview.open('${o.id}')">${label(o.title)}</button><span class="or-badge ${tone(o.tier)}">${label(o.tier)}</span><time>Found 26 Oct 2026</time><button type="button" class="or-row-more" aria-label="Actions for ${label(o.title)}" onclick="OpportunityReview.actions(event,'${o.id}')">${icon('dots','sm')}</button></header><div class="or-record-content"><section class="or-record-need"><h3>Their need</h3><p>${label(o.need)}</p><small>Who: ${label(o.team)}</small></section><div class="or-record-context"><section class="or-record-fit"><h3>${icon('tag','sm')} Your fit</h3><div class="or-list-products">${o.fit.map(f=>`<span class="or-fit ${fitTone(f.level)}">${icon(f.product==='Outreach'?'send':'search','xs')}<b>${label(f.product)}</b> ${label(f.level)}${f.lead?'<span class="or-lead-dot" title="Lead product" aria-label="Lead product"></span>':''}</span>`).join('')}</div></section><section class="or-record-trigger"><h3>${icon('cal','sm')} Started by <span class="or-source-tag">Company event</span></h3><p>${label(o.event)}</p><div class="or-list-evidence"><time class="or-event-date">${icon('cal','xs')}${label(o.eventDate)}</time><small>Verified on the source page</small>${o.priorities.length?`<span class="or-list-priorities">${icon('trend','xs')}${o.priorities.filter(p=>p.status==='Related').length} strategic priorities</span>`:''}</div></section></div></div><aside class="or-record-actions"><button class="or-committee-preview" type="button" aria-label="Open buying committee for ${label(o.title)}: 4 of 4 roles covered" onclick="OpportunityReview.open('${o.id}','committee')"><span class="or-committee-preview-title">Buying committee ${icon('arrowR','sm')}</span><span class="or-avatar-stack" aria-label="${label(committeePreview(o).join(', '))}">${committeePreview(o).map(name=>`<span title="${label(name)} · ${label(PEOPLE[name].role)}">${contactAvatar(name)}</span>`).join('')}</span><span class="or-committee-coverage">4/4 roles</span></button><button class="btn primary or-record-open" type="button" onclick="OpportunityReview.open('${o.id}')">View opportunity ${icon('arrowR','sm')}</button></aside></article>`;
  const results = () => {const items=filtered();return items.length?items.map(row).join(''):'<div class="or-empty" role="status"><strong>No opportunities match</strong><p>Try a different search or clear the filters.</p><button type="button" onclick="OpportunityReview.clear()">Clear filters</button></div>';};
  const countText = () => `${filtered().length} of ${OPPORTUNITIES.length-LIST.removed.size} opportunities`;
  const filterChips = () => FILTER_GROUPS.flatMap(([key,title])=>selections(key).map((value,i)=>`<span class="fchip explicit"><button class="fchip-main" aria-label="Edit ${label(title)} filter" onclick="OpportunityReview.fieldMenu(event,'${key}')">${label(title)} is <b>${label(value)}</b></button><button class="x" onclick="OpportunityReview.removeFilter('${key}',${i})" aria-label="Remove ${label(title)}: ${label(value)}">${icon('x','xs')}</button></span>`)).join('')+(FILTERS.match==='lead'?`<span class="fchip explicit"><button class="fchip-main" onclick="OpportunityReview.fieldMenu(event,'match')">Lead product only</button><button class="x" aria-label="Remove lead product only" onclick="OpportunityReview.setMatch('any')">${icon('x','xs')}</button></span>`:'');
  const FIELD_ICONS={product:'tag',fit:'circleCheck',started:'cal',timing:'clock',department:'users',evidence:'link',confidence:'circleCheck',committee:'users',match:'filter'};
  const railFields=()=>[['match','Product matching'],...FILTER_GROUPS.map(([key,title])=>[key,title]),['geography','Geography']];
  const railLibrary=()=>railFields().filter(([,title])=>title.toLowerCase().includes(LIST.railQuery.toLowerCase())).map(([key,title])=>`<button class="fr-item" data-or-field="${key}" aria-haspopup="menu" onclick="OpportunityReview.fieldMenu(event,'${key}')">${icon(FIELD_ICONS[key]||'filter','sm')}<span>${label(title)}</span><span class="plus">${icon('plus','xs')}</span></button>`).join('')||'<div class="fr-empty">No matching filters.</div>';
  const railSummary=()=>`<div class="big num" role="status">${filterCount()?`${filtered().length} matching ${filtered().length===1?'opportunity':'opportunities'}`:'Nothing narrowed yet'}</div><div class="sub">${filterCount()?`${filterCount()} filters · from ${OPPORTUNITIES.length-LIST.removed.size} opportunities`:'Add a filter to start narrowing'}</div>`;
  const filterRail=()=>`<aside class="filrail or-filter-rail" id="orFilterRail" aria-label="Opportunity filters"><div class="fr-tabs"><span class="fr-tab on">Filters</span><button class="fr-collapse" aria-label="Collapse opportunity filters" onclick="OpportunityReview.filters()">${icon('arrowL','sm')}</button></div><div class="fr-body"><div class="fr-count" id="orRailSummary">${railSummary()}</div><button class="btn or-ask-filter" onclick="OpportunityReview.askFilters()">${icon('sparkle','sm')} Ask Savant to filter</button><section class="fr-sec" id="orRailApplied" ${filterCount()?'':'hidden'}><div class="or-applied-heading"><span class="lbl">Applied</span><button class="tool" onclick="OpportunityReview.clear()">Clear all</button></div><div class="fr-chips" id="orRailChips">${filterChips()}</div></section><section class="fr-sec"><span class="lbl">Add a filter</span><label class="fr-search">${icon('search','sm')}<input aria-label="Search opportunity filters" placeholder="Search filters" value="${label(LIST.railQuery)}" oninput="OpportunityReview.searchFilters(this.value)"></label><div class="fr-lib" id="orRailLibrary">${railLibrary()}</div></section>${LIST.saved.length?`<section class="fr-sec"><span class="lbl">Saved</span>${LIST.saved.map((set,i)=>`<button class="fr-item" onclick="OpportunityReview.applySaved(${i})">${icon('bookmark','sm')}${label(set.name)}</button>`).join('')}</section>`:''}</div><div class="fr-foot"><button class="btn ghost sm" onclick="OpportunityReview.saveFilters()">${icon('bookmark','sm')} Save this set</button></div></aside>`;
  paperAIPotential = function () {
    return `<section class="or-workspace"><header class="or-page-head"><div><h2>Opportunities</h2><p>Needs at this account that your products can serve, ranked by fit and timing.</p></div><span>Reviewed 26 Oct 2026</span></header>${LIST.lastRemoved?`<div class="or-remove-notice" role="status">Opportunity removed from this view.<button onclick="OpportunityReview.undoRemove()">Undo</button></div>`:''}<div class="or-filter-layout">${LIST.rail?filterRail():''}<div class="or-list-shell"><div class="or-toolbar"><label class="pai-search">${icon('search')}<input type="search" aria-label="Search opportunities" placeholder="Search opportunities" value="${label(FILTERS.query)}" oninput="OpportunityReview.search(this.value)"></label><span class="or-toolbar-spacer"></span><button class="btn ghost sm or-filter" id="orFiltersButton" type="button" aria-controls="orFilterRail" aria-expanded="${LIST.rail}" onclick="OpportunityReview.filters(event)">${icon('filter','sm')} Filters <span class="badge num" id="orFilterCount" ${filterCount()?'':'hidden'}>${filterCount()}</span></button><button class="btn ghost sm or-filter" aria-haspopup="menu" onclick="OpportunityReview.menu(event,'sort')">${icon('sort','sm')} Sort: ${label(FILTERS.sort)} ${icon('chevD','xs')}</button></div><div class="or-applied" id="orApplied" ${filterCount()?'':'hidden'}>${filterChips()}</div><div class="or-tiers"><div class="seg" role="group" aria-label="Opportunity priority">${['All','Act now','Investigate','Monitor'].map(t=>`<button type="button" class="${FILTERS.tier===t?'on':''}" aria-pressed="${FILTERS.tier===t}" onclick="OpportunityReview.tier('${t}')">${t} <span class="n">${OPPORTUNITIES.filter(o=>!LIST.removed.has(o.id)&&(t==='All'||o.tier===t)).length}</span></button>`).join('')}</div><span id="orCount" role="status" aria-live="polite">${countText()}</span></div><div id="orResults" class="or-results">${results()}</div></div></div></section>`;
  };
  paperAIOpportunities = function(){return paperAIPotential();};

  const review = { opportunity: null, reachPage: 0, tab: 'opportunity', view: 'map', person: '', profileTab:'overview', enrichment:{}, search: '', message: '', trigger: null, overlay: null, sheetLayer: null, mapped: {}, stance: {}, history: {} };
  const storageKey = 'sprouts.opportunity-review.2026-10-26';
  try { const saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); review.mapped = saved.mapped || {}; review.stance = saved.stance || {}; review.history = saved.history || {}; } catch {}
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify({ mapped: review.mapped, stance: review.stance, history: review.history })); } catch {} };
  const mappedPeople = o => [...o.people, ...(review.mapped[o.id] || [])];
  const history = o => review.history[o.id] || [];
  const log = (o, text) => { review.history[o.id] = [{ text, time: new Date().toLocaleString() }, ...history(o)]; save(); };
  const currentDoc = () => { try { return window.top.document; } catch { return document; } };
  const pageDoc = () => { try { return window.parent.document; } catch { return document; } };
  const chip = (text, type = '') => `<span class="or-badge ${type}">${label(text)}</span>`;
  const sources = o => o.evidence.map(source => `<article class="or-evidence-row"><span class="or-evidence-icon">${icon('link', 'sm')}</span><div class="or-evidence-body"><div class="or-evidence-meta"><time>${label(source.date)}</time><span class="or-evidence-role ${source.role === 'Started this' ? 'is-origin' : ''}">${label(source.role)}</span></div><strong>${label(source.label)}</strong><small>${label(source.publisher)}</small>${source.signal && o.signal ? `<button class="or-evidence-signal" type="button" data-action="signal">${icon('radar', 'xs')} ${label(source.signal)}</button>` : ''}</div><a href="${label(source.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open source from ${label(source.publisher)}">Open source ${icon('external', 'xs')}</a></article>`).join('');
  const evidenceTrail = o => o.evidence.map(source => {
    const domain = new URL(source.url).hostname.replace(/^www\./, '');
    const publisher = domain === 'massdevice.com' ? 'MassDevice' : domain === 'auntminnie.com' ? 'AuntMinnie' : domain === 'pa.gov' ? 'Commonwealth of Pennsylvania' : 'Philips';
    const publisherLogo = domain === 'massdevice.com' ? 'massdevice.png' : domain === 'auntminnie.com' ? 'auntminnie.png' : domain === 'pa.gov' ? 'pennsylvania.png' : 'philips.png';
    const origin = source.role === 'Started this';
    return `<article class="or-proof-row ${origin ? 'is-origin' : ''}"><div class="or-proof-meta"><span class="or-evidence-role ${origin ? 'is-origin' : source.role === 'Basis' ? 'is-basis' : 'is-support'}">${icon(origin ? 'cal' : source.role === 'Basis' ? 'tag' : 'link','xs')}${label(source.role)}</span><time>${icon('cal','xs')}${label(source.date)}</time></div><strong class="or-proof-fact">${label(source.label)}</strong>${source.signal && o.signal ? `<button class="or-evidence-signal" type="button" data-action="signal">${icon('radar','xs')} ${label(source.signal)} ${icon('arrowR','xs')}</button>` : ''}<div class="or-proof-source"><span class="or-proof-publisher-icon"><img src="assets/source-logos/${publisherLogo}" alt="" aria-hidden="true"></span><div><span class="or-proof-publisher">${label(publisher)}<span>${label(domain)}</span></span><small>${label(source.publisher.replace(' · ' + domain, ''))}</small></div><a href="${label(source.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open source from ${label(source.publisher)}">Open source ${icon('external','xs')}</a></div></article>`;
  }).join('');
  const sectionHead = (title, glyph, description, count = '') => `<header class="or-section-head"><span class="or-section-icon">${icon(glyph, 'sm')}</span><div class="or-section-title"><h3>${title}</h3><p>${description}</p></div>${count ? `<span class="or-section-count">${count}</span>` : ''}</header>`;
  const fitCard = fit => `<article class="or-fit-card ${fit.lead ? 'is-lead' : ''} ${fitTone(fit.level)}"><header class="or-product-head"><span class="or-product-icon">${icon(fit.product === 'Outreach' ? 'send' : 'search', 'sm')}</span><div><strong>${label(fit.product)}</strong><small>${fit.lead ? 'Lead product' : 'Also fits'}</small></div><span class="or-fit ${fitTone(fit.level)}">${icon(fit.level === 'High' ? 'check' : 'info', 'sm')}${label(fit.level)} fit</span></header><div class="or-fit-body"><section class="or-fit-job"><h4>${icon('tag', 'sm')} Job it does here</h4><p>${label(fit.job)}</p></section><section class="or-fit-assessment"><h4>${icon('circleCheck', 'sm')} Why it fits</h4><p>${label(fit.why)}</p></section></div><footer class="or-fit-gap">${icon('info', 'sm')}<span>Problem your product solves</span><span class="or-fit-unrecorded">Not recorded</span></footer></article>`;
  // Illustrative portraits reused from Contacts; preserve the existing QA portrait for Pedro.
  // One stable mapping supplies previews, outreach cards, committee lists and full profiles.
  const CONTACT_PHOTOS = {
    "Pedro Andrade": "https://media.licdn.com/dms/image/v2/C5603AQHPGAwdAJpz9Q/profile-displayphoto-shrink_200_200/profile-displayphoto-shrink_200_200/0/1604966598365?e=2147483647&v=beta&t=O_KlLErEK0CtY60c1uyP3kB3mg4q_2J5f5M_f3899q0",
    "Gabor Bodo": "assets/avatars/mark-sullivan.png",
    "Jeff Cohen": "assets/avatars/alan-prescott.png",
    "Ravi Sogi": "assets/avatars/arun-nair.png",
    "Erik Kash": "assets/avatars/chris-dalton.png",
    "Neil Rauh": "assets/avatars/sam-whitfield.png",
    "Grace Baek": "assets/avatars/hana-sato.png",
    "José Gomes": "assets/avatars/marco-ferrari.png",
    "Andrea-Victoria Noelle": "assets/avatars/claire-donovan.png",
    "Ryan Kennedy": "assets/avatars/ryan-mitchell.png",
    "Jason Wilson": "assets/avatars/tom-fletcher.png",
    "Ron Jongerius": "assets/avatars/daniel-cohen.png",
    "Sevgi Çilengir": "assets/avatars/elena-vasquez.png",
    "Ruben Mus": "assets/avatars/kenji-watanabe.png",
    "Ibrahim Elawadi": "assets/contact-devansh-rao.png"
};
  const linkedinLogo = () => '<img class="or-linkedin-logo" src="assets/connectors/linkedin.svg" alt="" aria-hidden="true">';
  const roleChip = role => `<span class="pai-ai4-role or-role-chip ${role.toLowerCase().replaceAll(' ', '-')}">${label(role)}</span>`;
  const contactAvatar = name => `<span class="or-person-avatar">${label(name.split(' ').map(w => w[0]).slice(0,2).join(''))}${CONTACT_PHOTOS[name] ? `<img src="${label(CONTACT_PHOTOS[name])}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
  const outreachPeople = o => o.outreachPeople || o.first.slice(0,2);
  const nextContacts = o => {
    const people = outreachPeople(o), pageSize = 2, pages = Math.ceil(people.length / pageSize);
    const page = Math.min(review.reachPage || 0, pages - 1), start = page * pageSize;
    return `<section class="or-contact-group" aria-label="Recommended outreach order">${people.length > 2 ? `<header class="or-contact-group-head"><span>People to reach</span><span class="or-section-count">${people.length}</span></header>` : ''}<div class="or-next-contacts" id="orReachContacts">${people.slice(start,start+pageSize).map((name,index) => `<div class="or-reach-card"><span class="or-reach-order">${start + index ? 'Then connect' : 'Start here'}</span><button type="button" class="or-reach-person" data-action="reach-contact" data-name="${label(name)}" aria-label="View ${label(name)} and outreach guidance">${contactAvatar(name)}<span><strong>${label(name)}</strong>${roleChip(PEOPLE[name].role)}</span>${icon('arrowR','xs')}</button><a class="or-reach-link" href="${label(PEOPLE[name].linkedin)}" target="_blank" rel="noopener noreferrer" aria-label="Reach out to ${label(name)} on LinkedIn">${linkedinLogo()}<span>Reach out on LinkedIn</span></a></div>`).join('')}</div>${pages > 1 ? `<footer class="or-contact-pagination"><span role="status" aria-live="polite">${start + 1 === people.length ? people.length : `${start + 1}–${Math.min(start+pageSize,people.length)}`} of ${people.length} people</span><div><button type="button" data-action="reach-page" data-direction="-1" aria-label="Previous contacts" aria-controls="orReachContacts" ${page === 0 ? 'disabled' : ''}>${icon('arrowL','xs')}</button><button type="button" data-action="reach-page" data-direction="1" aria-label="Next contacts" aria-controls="orReachContacts" ${page === pages-1 ? 'disabled' : ''}>${icon('arrowR','xs')}</button></div></footer>` : ''}</section>`;
  };

  const heading=(title,glyph,meta='')=>`<header class="or-qa-section-heading"><h3>${icon(glyph,'sm')}${title}</h3>${meta?`<span>${meta}</span>`:''}</header>`;
  const previewContactTarget = (o, name) =>
    `data-priority-open-detail="${label(o.id)}" data-priority-destination="committee" data-priority-person="${label(name)}"`;

  function priorityIdeaSummary(o, preview) {
    const context = o.priorityContext;
    const fit = o.fit[0];
    return `<section class="or-qa-section or-qa-summary" aria-label="Opportunity summary">
      ${preview ? '' : heading('Opportunity context','route')}
      <div class="or-qa-summary-grid or-priority-idea-grid">
        <article class="or-qa-summary-need"><h4>${icon('target','sm')}Potential need</h4><strong>${label(o.need)}</strong></article>
        ${fit ? `<article class="or-qa-summary-fit"><h4>${icon('tag','sm')}Fit to validate</h4><strong>${label(fit.product)}</strong><p>${label(fit.job)}</p></article>` : ''}
        <article class="or-qa-summary-move"><h4>${icon('arrowR','sm')}Recommended move</h4><strong>${label(o.move)}</strong></article>
        <article class="or-qa-summary-trigger"><h4>${icon('link','sm')}Priority context</h4><strong>${label(context.title)}</strong><p>${label(context.summary)}</p></article>
      </div>
    </section>`;
  }

  function priorityIdeaView(o) {
    const sources = o.priorityContext.sources;
    return `<div class="or-qa-detail">${priorityIdeaSummary(o, false)}
      <section class="or-qa-section">${heading('Priority sources','link')}
        ${sources.length ? `<p class="or-qa-small">These sources provide context for the priority.</p>
          <div class="or-qa-evidence">${sources.map(([publisher,title,url]) =>
            `<article><time>${label(publisher)}</time>${chip('Context','quiet')}<div><a href="${label(url)}" target="_blank" rel="noopener noreferrer">${label(title)} ${icon('external','xs')}</a></div></article>`
          ).join('')}</div>` : '<p class="or-qa-empty">No sources are recorded for this priority.</p>'}
      </section>
    </div>`;
  }

  function opportunitySummary(o, { preview = false } = {}) {
    if (o.priorityContext) return priorityIdeaSummary(o, preview);
    const fit = o.fit[0];
    const source = o.evidence.find(item => item.role === 'Started this');
    const origin = `<article class="or-qa-summary-trigger"><h4>${icon('cal','sm')}Started by</h4>${
      preview ? `<time class="or-qa-small">${label(o.eventDate)}</time>` : chip('Company event','quiet')
    }<p>${label(o.event)}</p>${
      preview ? (source ? `<a class="priority-preview-source" href="${label(source.url)}" target="_blank" rel="noopener noreferrer">${label(new URL(source.url).hostname.replace(/^www\./,''))} ${icon('external','xs')}</a>` : '') :
        `<div class="or-qa-card-note"><time>${label(o.timing)} · ${label(o.eventDate)}</time><span>${icon('check','xs')}Verified on the source page</span></div>`
    }</article>`;
    const need = `<article class="or-qa-summary-need"><h4>${icon('target','sm')}Their need</h4><strong>${label(o.need)}</strong><p class="or-qa-who">${label(preview ? o.department : 'Who: '+o.team)}</p></article>`;
    const product = `<article class="or-qa-summary-fit"><h4>${icon('tag','sm')}Your fit</h4><div class="or-qa-fit-title"><strong>${label(fit.product)}</strong>${chip(fit.level+' fit',fitTone(fit.level))}</div>${o.fit.length>1?`<span class="or-qa-small">+ ${o.fit.length-1} more product</span>`:''}<p>${label(preview ? fit.job : fit.why)}</p></article>`;
    const move = `<article class="or-qa-summary-move"><h4>${icon('arrowR','sm')}Recommended move</h4><strong>${label(o.move)}</strong>
      <div class="or-qa-reach-people" aria-label="People to reach">${o.first.slice(0,2).map(name => {
        const action = preview ? previewContactTarget(o,name) : `data-action="reach-contact" data-name="${label(name)}"`;
        return `<button type="button" ${action} aria-label="View ${label(name)} and outreach guidance">${contactAvatar(name)}<span><strong>${label(name)}</strong><small>${label(PEOPLE[name].role)}</small></span>${icon('chevR','sm')}</button>`;
      }).join('')}</div></article>`;
    return `<section class="or-qa-section or-qa-summary" aria-label="Opportunity summary">
      ${preview ? '' : heading('How we found this','route')}
      <div class="or-qa-summary-grid">${preview ? need+product+move+origin : origin+need+product+move}</div>
      ${preview ? `<details class="priority-preview-rationale"><summary>${icon('info','sm')}Why ${label(o.tier)}?${icon('chevD','xs')}</summary><p>${label(fit.why)}</p></details>` :
        `<div class="or-qa-reason">${icon('sparkle','sm')}<p>${label(o.whyTier)}</p></div>`}
    </section>`;
  }

  const opportunityView = o => {
    if (o.priorityContext) return priorityIdeaView(o);
    return `<div class="or-qa-detail">${opportunitySummary(o)}
      <section class="or-qa-section">${heading('Evidence','link',o.evidence.length+' distinct facts')}<div class="or-qa-evidence" aria-label="Public facts behind this account need">${o.evidence.map(source=>`<article><time>${label(source.date)}</time>${chip(source.role,source.role==='Started this'?'review':'quiet')}<div><strong>${label(source.label)}</strong><a href="${label(source.url)}" target="_blank" rel="noopener noreferrer">${label(source.publisher)}${icon('external','xs')}</a>${source.signal?`<button class="or-evidence-signal" type="button" data-action="signal">${icon('radar','xs')}${label(source.signal)}</button>`:''}</div></article>`).join('')}</div></section>
      <section class="or-qa-section">${heading('Your fit','tag',o.fit.length+' '+(o.fit.length===1?'product':'products'))}<div class="or-qa-products">${o.fit.map(fit=>`<article><header><span class="or-qa-product-icon">${icon(fit.product==='Outreach'?'send':'search','sm')}</span><strong>${label(fit.product)}</strong><span>${fit.lead?'Lead product':'Also fits'}</span>${chip(fit.level+' fit',fitTone(fit.level))}</header><dl><div><dt>Job it does here</dt><dd>${label(fit.job)}</dd></div><div><dt>Why it fits</dt><dd>${label(fit.why)}</dd></div><div><dt>Problem your product solves</dt><dd class="or-qa-small">Not recorded</dd></div></dl></article>`).join('')}</div></section>
      <section class="or-qa-section">${heading('Strategic priorities','trend')}<div class="or-qa-priorities">${o.priorities.length?o.priorities.map(p=>`<div><span>#${p.rank}</span><strong>${label(p.title)}</strong>${chip(p.status,p.status==='Basis'?'review':'quiet')}</div>`).join(''):'<p class="or-qa-empty">No strategic priority is linked to this need.</p>'}</div></section>
      <section class="or-qa-section">${heading('Signals on this opportunity','radar')}${o.signal?`<button class="or-qa-signal" type="button" data-action="signal"><span>${icon('radar','sm')}<strong>${label(o.signal.title)}</strong>${chip(o.signal.relation,'quiet')}</span><span>View signal ${icon('arrowR','sm')}</span></button>`:'<p class="or-qa-empty">No tracked signal is linked to this opportunity.</p>'}</section>
      <section class="or-qa-section">${heading('History','clock')}<ol class="or-qa-history">${o.history.map(item=>{const [date,event,...details]=item.split(' · ');return `<li><span class="or-qa-history-dot"></span><time>${label(date)}</time><strong>${label(event)}</strong>${details.length?`<span>${label(details.join(' · '))}</span>`:''}</li>`;}).join('')}</ol></section></div>`;
  };
  const COMMITTEE_ROLES = ['Champion','Economic Buyer','Technical Buyer','User Buyer'];
  const priorityIdeaCommittee = () => `<div class="or-qa-section or-priority-idea-committee">
    ${heading('Buying committee','users')}
    <p class="or-qa-small">Start by confirming who owns this initiative.</p>
  </div>`;
  function previewCommittee(o) {
    const mapped = mappedPeople(o);
    const groups = COMMITTEE_ROLES.map(role => ({
      role,
      people: mapped.filter(name => PEOPLE[name].role.replace(/^Suggested /,'') === role)
    }));
    const covered = groups.filter(group => group.people.length).length;
    const tabs = [
      ['opportunity', 'Opportunity', 'target', ''],
      ['committee', 'Buying committee', 'users', `<span class="n">${covered}/${COMMITTEE_ROLES.length} roles</span>`]
    ];
    return {
      tabs: `<nav class="or-drawer-tabs priority-preview-tabs" aria-label="Opportunity sections">
        <div class="seg or-tab-track" role="tablist" aria-label="Opportunity sections">${tabs.map(([key,title,glyph,count]) =>
          `<button type="button" role="tab" id="priority-tab-${key}" aria-controls="priority-panel-${key}"
            aria-selected="${key==='opportunity'}" tabindex="${key==='opportunity'?0:-1}"
            class="${key==='opportunity'?'on':''}" data-priority-synopsis-tab="${key}">${icon(glyph,'xs')}${title}${count}</button>`
        ).join('')}</div></nav>`,
      body: o.priorityContext ? priorityIdeaCommittee() : `<section class="or-bc-roster priority-committee-roster" aria-label="Mapped buying committee">
        <header class="priority-committee-heading"><div><h3>Mapped committee</h3><p>Roles are inferred and need confirmation.</p></div>${chip(`${mapped.length} people`,'quiet')}</header>
        <div class="priority-committee-roles">${groups.map(({role,people}) =>
          `<section class="or-bc-role-group"><h4>${roleChip(role)}<span>${people.length}</span></h4>
            ${people.length ? people.map(name =>
              `<button class="or-bc-compact-person" type="button" ${previewContactTarget(o,name)}
                aria-label="View ${label(name)} in the buying committee">${contactAvatar(name)}
                <span class="or-bc-compact-copy"><strong>${label(name)}</strong><span>${label(PEOPLE[name].title)}</span></span>
                ${icon('chevR','sm')}</button>`
            ).join('') : '<p class="or-qa-small priority-committee-gap">No one mapped yet</p>'}
          </section>`
        ).join('')}</div>
      </section>`
    };
  }
  const committeePeople = o => mappedPeople(o).filter(name=>!review.committeeSearch||`${name} ${PEOPLE[name].title} ${PEOPLE[name].role}`.toLowerCase().includes(review.committeeSearch.toLowerCase()));
  const personCard = name => {
    const p=PEOPLE[name],stance=review.stance[`${review.opportunity?.id}:${name}`]||'Unknown';
    return `<button class="or-bc-person ${review.person===name?'selected':''}" data-action="person" data-name="${label(name)}" aria-pressed="${review.person===name}" type="button">${contactAvatar(name)}<span class="or-bc-person-copy"><strong>${label(name)}</strong><small>${label(p.title)}</small><span class="or-bc-person-meta">${p.level}${stance!=='Unknown'?`<span class="or-bc-stance-label">${label(stance)}</span>`:''}</span></span><span class="or-bc-person-end">${icon('chevR','xs')}<span title="${label(enrichmentLabel(name,'email'))}" aria-label="Email: ${label(enrichmentLabel(name,'email'))}">${icon('mail','xs')}</span></span></button>`;
  };
  // Compact navigator uses Account contacts typography; full context stays in the profile.
  const committeeCard = name => {
    const p=PEOPLE[name],selected=review.person===name;
    return `<button class="or-bc-compact-person ${selected?'is-selected':''}" data-action="person" data-name="${label(name)}" aria-pressed="${selected}" type="button" title="${label(name+' · '+p.title)}">${contactAvatar(name)}<span class="or-bc-compact-copy"><strong>${label(name)}</strong><span>${label(p.title)}</span></span><span class="or-bc-compact-chevron" aria-hidden="true">${icon('chevR','sm')}</span></button>`;
  };
  const personInspector = (o, showProfileAction = true) => {
    if(!review.person)return `<div class="or-inspector-empty">${icon('users')}Select a person to review their relevance and plan your approach.</div>`;
    const name=review.person,p=PEOPLE[name],role=p.role.replace('Suggested ',''),stance=review.stance[`${o.id}:${name}`]||'Unknown';
    const approach=p.reach.replace(/^Not enriched yet: start on LinkedIn, or enrich to get an email\. /,'');
    return `<header class="or-bc-detail-head">${contactAvatar(name)}<div><div class="or-bc-detail-name"><h3>${label(name)}</h3></div><p>${label(p.title)}</p><div class="or-bc-role-line">${roleChip(p.role)}<button type="button" class="or-bc-role-help" aria-label="About the ${label(role)} role" title="${label(ROLE_HELP[role]||'Role relevance needs confirmation.')}">${icon('info','xs')}</button><span>Role not confirmed</span></div></div></header>
      <section class="or-bc-relevance"><h4>${icon('users','sm')} Why this person matters</h4><p>${label(p.why)}</p></section>
      <section class="or-bc-approach"><div class="or-bc-approach-heading"><span>${icon('send','sm')}</span><h4>Recommended approach</h4></div><p>${label(approach)}</p><div class="or-bc-outreach-actions">${p.linkedin?`<a class="btn primary sm or-bc-linkedin" href="${label(p.linkedin)}" target="_blank" rel="noopener noreferrer">${linkedinLogo()} Open LinkedIn ${icon('external','xs')}</a>`:''}<button class="btn ${p.linkedin?'ghost':'primary'} sm" type="button" data-action="enrich" ${review.message==='enriching'?'disabled aria-busy="true"':''}>${icon(review.message==='enriching'?'refresh':'mail','sm')}${review.message==='enriching'?'Enriching…':'Enrich email'}</button></div><div class="or-bc-contactability">${icon('mail','xs')}<span>${label(enrichmentLabel(name,'email'))}</span><span class="or-bc-help" title="${label(enrichmentHelp(name,'email'))}">${icon('info','xs')}</span></div>${!p.linkedin?'<small class="or-bc-no-link">A LinkedIn URL is not available for this contact.</small>':''}</section>
      <section class="or-bc-assessment"><div class="or-bc-assessment-title"><h4>Opportunity assessment</h4><span>For this committee</span></div><div class="or-bc-fit"><span>Persona fit</span>${chip(p.fit,fitTone(p.fit))}<span class="or-bc-help" title="Fit is based on role and opportunity context, independently of contact enrichment.">${icon('info','xs')}</span></div><div class="or-bc-stance-heading"><strong>Stance</strong><span>${stance==='Unknown'?'No assessment recorded':'Recorded by your team'}</span></div><div class="seg or-bc-stance" role="group" aria-label="Stance for ${label(name)}">${['Unknown','Supporter','Neutral','Opposed'].map(value=>`<button type="button" data-action="stance" data-value="${value}" aria-pressed="${stance===value}" class="${stance===value?'on':''}">${value}</button>`).join('')}</div><p class="or-bc-assessment-note">${stance==='Unknown'?'Record their position after a conversation. Role fit does not imply support.':'Your assessment applies to this opportunity. Supporting evidence has not been attached.'}</p></section>
      ${showProfileAction?`<footer class="or-bc-detail-footer"><span>${QA_PROFILES[name]?label(QA_PROFILES[name].department):'Philips · '+label(p.level)}</span><button type="button" data-action="contact">View full profile ${icon('arrowR','xs')}</button></footer>`:''}`;
  };
  const committeeNode = name => {
    const p=PEOPLE[name],selected=review.person===name,checked=(review.checked||[]).includes(name),stance=review.stance[`${review.opportunity?.id}:${name}`]||'Unknown';
    return `<article class="or-qa-node ${selected?'is-selected':''}"><div class="or-qa-node-top"><button type="button" class="cbox ${checked?'on':''}" role="checkbox" aria-checked="${checked}" aria-label="Select ${label(name)}" data-action="select-person" data-name="${label(name)}">${checked?icon('check','xs'):''}</button>${contactAvatar(name)}<button type="button" class="or-qa-node-name" data-action="person" data-name="${label(name)}" aria-pressed="${selected}" aria-label="Open profile for ${label(name)}">${label(name)}</button>${p.linkedin?`<a href="${label(p.linkedin)}" target="_blank" rel="noopener noreferrer" aria-label="${label(name)} on LinkedIn">${linkedinLogo()}</a>`:''}</div><button type="button" class="or-qa-node-body" data-action="person" data-name="${label(name)}" tabindex="-1"><span>${label(p.title)}</span>${roleChip(p.role.replace('Suggested ',''))}</button><button type="button" class="or-qa-node-stance" data-action="node-stance" data-name="${label(name)}" title="Review stance in profile">${icon('info','xs')}${label(stance)}${icon('chevD','xs')}</button></article>`;
  };
  const embeddedProfile = o => {
    if(!review.person)return '';
    const name=review.person,p=PEOPLE[name],profile=QA_PROFILES[name],tab=review.embeddedTab||'context',stance=review.stance[`${o.id}:${name}`]||'Unknown';
    const context=profileSection('Why they’re on this committee',`<p>${label(p.why)}</p><div class="or-qa-role-explanation"><strong>The ${label(p.role.replace('Suggested ',''))} role</strong><p>${label(ROLE_HELP[p.role.replace('Suggested ','')]||'Role relevance needs confirmation.')}</p></div>`)+profileSection('Recommended approach',`<div class="or-qa-approach">${icon('sparkle','sm')}<p>${label(p.reach.replace(/^Not enriched yet: start on LinkedIn, or enrich to get an email\. /,''))}</p></div>`)+profileSection('Contact details',`<div class="pai-contact-detail-list">${contactField(name,'email')}${contactField(name,'phone')}</div>`)+profileSection('Opportunity assessment',`<div class="or-qa-persona"><span>Persona fit</span>${chip(p.fit,fitTone(p.fit))}</div><p class="or-qa-small">Based on role and opportunity context, independently of enrichment.</p><h4>Stance</h4><div class="seg" role="group" aria-label="Stance for ${label(name)}">${['Unknown','Supporter','Neutral','Opposed'].map(value=>`<button type="button" data-action="stance" data-value="${value}" aria-pressed="${stance===value}" class="${stance===value?'on':''}">${value}</button>`).join('')}</div>`);
    return `<aside class="or-qa-profile pai-contact-sheet pai-prospect-contact-sheet" aria-label="Contact profile for ${label(name)}"><header class="or-qa-profile-head"><div class="or-qa-profile-top"><span>Contact profile</span><button type="button" class="pai-icon-btn" data-action="close-embedded-profile" aria-label="Close contact profile">${icon('x','sm')}</button></div><div class="pai-prospect-contact-identity">${contactAvatar(name)}<div class="pai-prospect-contact-title"><div class="pai-prospect-contact-name"><h2>${label(name)}</h2>${p.linkedin?`<a class="dai-account-name-link pai-prospect-contact-linkedin" href="${label(p.linkedin)}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile for ${label(name)}">${linkedinLogo()}</a>`:''}</div><p>${label(p.title)} <span>at</span> <strong>Philips</strong></p>${roleChip(p.role.replace('Suggested ',''))}</div></div>${profile?.location?`<div class="or-qa-profile-meta">${icon('mapPin','xs')}${label(profile.location)}</div>`:''}</header><nav class="or-qa-profile-tabs"><div class="seg" role="tablist" aria-label="Contact context"><button type="button" role="tab" aria-selected="${tab==='context'}" tabindex="${tab==='context'?0:-1}" class="${tab==='context'?'on':''}" data-action="embedded-tab" data-tab="context">${icon('users','xs')}Committee context</button><button type="button" role="tab" aria-selected="${tab==='overview'}" tabindex="${tab==='overview'?0:-1}" class="${tab==='overview'?'on':''}" data-action="embedded-tab" data-tab="overview">${icon('user','xs')}Overview</button></div></nav><div class="or-qa-profile-body pai-contact-sheet-body or-contact-sheet-body" role="tabpanel" aria-label="${tab==='context'?'Committee context':'Contact overview'}">${tab==='context'?context:profileBody(o)}</div></aside>`;
  };
  const committeeView = o => {
    if (o.priorityContext) return priorityIdeaCommittee();
    const mapped=mappedPeople(o),visible=committeePeople(o),candidates=o.suggested.filter(name=>!mapped.includes(name)),checked=review.checked||[];
    const represented=COMMITTEE_ROLES.filter(role=>mapped.some(name=>PEOPLE[name].role.replace('Suggested ','')===role));
    const levels=[['VP','Vice presidents'],['Director','Directors'],['Manager','Managers']];
    const groups=levels.map(([level,title])=>{const people=visible.filter(name=>PEOPLE[name].level===level);return people.length?`<section class="or-qa-map-level"><h4>${title}<span>${people.length}</span></h4><div class="or-qa-map-row">${people.map(committeeNode).join('')}</div></section>`:'';}).join('');
    return `<div class="or-qa-committee"><div class="or-qa-committee-toolbar"><div><strong>${represented.length} of 4 roles mapped</strong><span>Confirmation not recorded</span></div><div><button class="btn ghost sm" type="button" data-action="history">${icon('clock','sm')}History</button><button class="btn ghost sm" type="button" data-action="auto-map">${icon('sparkle','sm')}Auto-map</button><button class="btn ghost sm" type="button" data-action="reset-map">${icon('refresh','sm')}Reset</button><button class="btn ghost sm" type="button" data-action="refresh" ${review.message==='refreshing'?'disabled aria-busy="true"':''}>${icon('refresh','sm')}${review.message==='refreshing'?'Refreshing…':'Refresh committee'}</button></div></div>
      <div class="or-qa-map-toolbar"><button class="btn ghost sm" type="button" role="checkbox" aria-checked="${checked.length===mapped.length?'true':checked.length?'mixed':'false'}" data-action="select-all"><span class="cbox ${checked.length===mapped.length?'on':checked.length?'part':''}" aria-hidden="true">${checked.length===mapped.length?icon('check','xs'):checked.length?'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8"/></svg>':''}</span>${checked.length?checked.length+' selected':'Select all'}</button><button class="btn ghost sm" type="button" data-action="committee-segment" ${!checked.length?'disabled':''}>${icon('folder','sm')}Add to segment</button><button class="btn ghost sm" type="button" data-action="committee-message" ${!checked.length?'disabled':''}>${icon('mail','sm')}Message</button><span class="or-qa-map-legend"><i></i>Inferred reporting line</span></div>
      <div class="or-qa-map-layout"><div class="or-qa-map-shell"><div class="or-qa-map-insight">${icon('sparkle','sm')}<strong>Buying committee insights</strong><span>${represented.length} of 4 roles covered across ${mapped.length} mapped people</span></div><div class="or-qa-map-viewport" tabindex="0" aria-label="Committee hierarchy map. Scroll to explore."><div class="or-qa-map" style="zoom:${review.mapZoom||1}">${groups||'<p class="or-qa-empty">No people match this search.<button type="button" data-action="clear-committee-search">Clear search</button></p>'}</div></div><div class="or-qa-map-controls"><span>${mapped.length} people</span><div><button type="button" data-action="zoom-out" aria-label="Zoom out">−</button><span data-map-zoom>${Math.round((review.mapZoom||1)*100)}%</span><button type="button" data-action="zoom-in" aria-label="Zoom in">+</button><button type="button" data-action="zoom-fit" aria-label="Fit hierarchy map">${icon('expand','sm')}</button></div></div></div></div>
      ${candidates.length?`<section class="or-qa-suggestions"><h3>Suggested people <span>${candidates.length}</span></h3><div>${candidates.map(name=>`<article>${contactAvatar(name)}<div><strong>${label(name)}</strong><p>${label(PEOPLE[name].title)}</p>${roleChip(PEOPLE[name].role.replace('Suggested ',''))}</div><button class="btn ghost sm" type="button" data-action="add-person" data-name="${label(name)}">${icon('plus','sm')}Add to committee</button></article>`).join('')}</div></section>`:''}<p class="or-qa-map-note">${icon('info','sm')}Reporting lines are inferred from department and seniority; they are not verified. Select a person to review their profile, relevance and outreach approach.</p></div>`;
  };
  const contactView = o => `<div class="or-profile"><button class="or-back" type="button" data-action="back-profile">${icon('arrowL', 'xs')} Back to ${review.returnToOpportunity ? 'opportunity' : 'buying committee'}</button><div class="or-profile-intro"><h3>Contact details</h3><p>Philips · ${label(PEOPLE[review.person].role)} · ${label(PEOPLE[review.person].level)}</p></div><div class="or-person-inspector or-profile-inspector">${personInspector(o, false)}</div></div>`;
  const planView = o => `<section class="or-section or-plan"><button class="or-back" type="button" data-action="back-plan">${icon('arrowL', 'xs')} Back to opportunity</button><div class="or-plan-head"><span>${icon('sparkle', 'sm')}</span><div><h3>Pursuit plan</h3><p>Suggested steps based on the opportunity context. Confirm the need and decision roles with Philips before outreach.</p></div></div><ol><li><small>01 · Validate the need</small><strong>Ask ${label(o.first[0])} to confirm whether this need is an active initiative.</strong><p>${label(o.need)} The public event supports timing; the buying initiative still needs direct confirmation.</p></li><li><small>02 · Align the buying group</small><strong>Verify decision ownership with ${label(o.first[1])} and the remaining committee roles.</strong><p>Use the buying committee tab to inspect role fit and record confirmed stance.</p></li><li><small>03 · Test your fit</small><strong>Frame a focused ${label(o.fit[0].product)} use case.</strong><p>${label(o.fit[0].why)}</p></li></ol><div class="or-plan-evidence"><h4>Evidence to review</h4>${sources(o)}</div></section>`;
  const signalView = o => `<section class="or-section or-signal-detail"><button class="or-back" type="button" data-action="back">${icon('arrowL', 'xs')} Back to opportunity</button><h3>${label(o.signal.title)}</h3><p class="or-section-intro">Expansion & renewal · AI generated · Tracking · Neutral · Supports this opportunity</p><div class="or-signal-prompt"><small>Signal prompt</small><strong>${label(o.signal.prompt)}</strong></div><div class="or-signal-finding"><small>Current finding</small><p>${label(o.signal.finding)}</p></div><h4>Sources</h4>${sources({ evidence: o.signal.evidence })}<h4>Associated opportunity</h4><button type="button" class="or-linked-item or-signal-button" data-action="back">${label(o.title)} ${icon('arrowR', 'xs')}</button></section>`;
  const historyView = o => `<section class="or-section or-committee-history"><button class="or-back" type="button" data-action="back-committee">${icon('arrowL', 'xs')} Back to committee</button><h3>Committee history</h3><p class="or-section-intro">Only changes to membership or stance are recorded.</p>${history(o).length ? history(o).map(item => `<article><time>${label(item.time)}</time><strong>${label(item.text)}</strong></article>`).join('') : '<p class="or-empty-inline">No committee changes have been made in this prototype session.</p>'}</section>`;
  const enrichmentLabel=(name,field)=>review.enrichment[`${name}:${field}`]==='not-found'?'No verified result found':'Not enriched yet';
  const enrichmentHelp=(name,field)=>review.enrichment[`${name}:${field}`]==='not-found'?'This enrichment attempt returned no verified result. This does not mean the contact has no '+field+'.':'No enrichment has been run. Availability and verification are not known yet.';
  const contactField=(name,field)=>`<div class="pai-contact-detail-row is-unenriched" title="${label(enrichmentHelp(name,field))}">${icon(field==='email'?'mail':'phone')}<small>${field==='email'?'Email':'Phone'}</small><strong>${label(enrichmentLabel(name,field))}</strong><button class="pai-prospect-enrich-phone" type="button" data-action="enrich" data-field="${field}" ${review.message==='enriching'?'disabled':''} ${review.enrichingField===field&&review.message==='enriching'?'aria-busy="true"':''}>${review.enrichingField===field&&review.message==='enriching'?'<span class="pai-prospect-enrich-spinner" aria-hidden="true"></span>Enriching…':'Enrich'}</button></div>`;
  const profileSection=(title,body,extra='')=>`<section class="pai-contact-sheet-section ${extra}"><h3>${label(title)}</h3>${body}</section>`;
  const profileBody = o => {
    const name=review.person,p=PEOPLE[name],profile=QA_PROFILES[name],tab=review.profileTab||'overview';
    if(tab==='history')return profileSection('Contact history',profile?.historyEvents?.length?profile.historyEvents.map(item=>`<article class="or-contact-history-item">${icon('clock')}<div><strong>${label(item.text)}</strong><time>${label(item.time)}</time></div></article>`).join(''):'<p>No contact history is available in the current record.</p>');
    if(tab==='warm')return typeof paiContactEmptySection==='function'?paiContactEmptySection('Warm introduction paths','No introduction path available',profile?.warmUnavailable||'No verified introduction path is attached to this contact.','warm'):profileSection('Warm introduction paths','<p>No verified introduction path is available.</p>');
    if(tab==='opportunities')return profileSection('Potential opportunities',OPPORTUNITIES.filter(item=>mappedPeople(item).includes(name)).map(item=>`<button class="or-contact-opportunity" type="button" data-action="contact-opportunity" data-id="${item.id}"><span>${chip(item.tier,tone(item.tier))}<strong>${label(item.title)}</strong><small>${roleChip(p.role)}</small></span>${icon('arrowR')}</button>`).join('')||'<p>No linked opportunity is recorded.</p>');
    const experience=profile&&typeof paiProspectContactExperienceMarkup==='function'?paiProspectContactExperienceMarkup(profile):`<p>${label(p.title)} · Philips</p><p>Employment dates and earlier roles are not available in this record.</p>`;
    const education=profile?.education?.length?profile.education.map(item=>`<div class="pai-contact-education"><span class="pai-contact-history-logo">${icon('graduation')}</span><div><strong>${label(item[0])}</strong><span>${label(item[1])}</span><small>${label(item[2])}</small></div></div>`).join(''):'<p>Education is not available in this record.</p>';
    return profileSection(`About ${name}`,`<div class="pai-contact-detail-list">${contactField(name,'email')}${contactField(name,'phone')}</div>`,'pai-prospect-about-section')+`<div class="pai-prospect-profile-grid"><div class="pai-prospect-profile-main">${profileSection('Work experience',experience)}</div><div class="pai-prospect-profile-aside">${profileSection('Education',education)}${profile?.certifications?.length?profileSection('Certifications',`<ul class="or-profile-certifications">${profile.certifications.map(item=>`<li>${icon('check','xs')}${label(item)}</li>`).join('')}</ul>`):''}</div></div>`;
  };
  const contactSheetMarkup = o => {
    const name=review.person,p=PEOPLE[name],profile=QA_PROFILES[name],tab=review.profileTab||'overview';
    const person={name,title:p.title,role:p.role,photo:CONTACT_PHOTOS[name]||''};
    const data={...profile,opportunities:[],tenure:profile?.since?`In role since ${profile.since}`:'Tenure not available'};
    const actions=`<button class="btn primary sm" type="button" data-action="committee-context">${icon('users')} View committee context</button>`;
    let header=paiContactProfileHeader(person,data,'Philips',name.replaceAll("'","\\'"),{unified:true,source:{label:'Account Intelligence',icon:'building'},breadcrumbMiddle:'Philips',actionsMarkup:''});
    header=header.replaceAll('onclick="closePaperAIOverlay()"','data-action="close-contact-sheet"').replace('aria-label="Close"','aria-label="Close contact details"').replace('<h2>','<h2 id="orContactSheetTitle">');
    header=header.replace(/onclick="paiToast\('[^']*'\)"/,`data-action="profile-linkedin" ${p.linkedin?'':'disabled'}`);
    const tabs=[['overview','Overview','user'],['opportunities','Opportunities','trend'],['engagement','Engagement','pulse'],['warm','Intro paths','link'],['history','History','clock']];
    const tabIcon=key=>typeof paiContactLucide==='function'?paiContactLucide(key,'ic sm'):icon(key);
    const sectionTitle=({overview:'Contact profile',opportunities:'Potential opportunities',warm:'Warm intro paths',history:'Contact history'})[tab]||'Contact profile';
    return `<div class="or-contact-layer"><div class="or-contact-scrim" data-action="close-contact-sheet"></div><section class="or-contact-sheet pai-contact-sheet pai-prospect-contact-sheet" role="dialog" aria-modal="true" aria-labelledby="orContactSheetTitle"><header class="pai-contact-sheet-head">${header}<nav class="pai-contact-sheet-tabs" role="tablist" aria-label="Contact profile sections"><div class="seg pai-prospect-contact-tabgroup" role="presentation">${tabs.map(([key,text,glyph])=>`<button type="button" role="tab" id="orProfileTab-${key}" aria-controls="orProfilePanel" aria-selected="${tab===key}" tabindex="${tab===key?'0':'-1'}" class="${tab===key?'on':''}" data-action="profile-tab" data-tab="${key}" ${key==='engagement'?'disabled title="Coming soon"':''}>${tabIcon(glyph)}${text}</button>`).join('')}</div></nav></header><div class="or-contact-sheet-body pai-contact-sheet-body" id="orProfilePanel" role="tabpanel" aria-labelledby="orProfileTab-${tab}"><div class="pai-prospect-contact-body-head">${tabIcon(tabs.find(item=>item[0]===tab)?.[2]||'user')}<h3>${sectionTitle}</h3></div><div class="pai-prospect-contact-content">${profileBody(o)}</div></div><footer class="pai-contact-sheet-foot"><span class="or-contact-feedback" role="status" aria-live="polite">${review.message&&review.message!=='enriching'?label(review.message):'Philips · Buying committee'}</span>${actions}<button class="btn ghost sm" type="button" data-action="close-contact-sheet">Done</button></footer></section></div>`;
  };

  const opportunityHero = (o, preview = false) => `<header class="or-drawer-head"><div class="or-hero-meta"><span class="or-hero-logo"><img src="assets/source-logos/philips.png" alt="Philips logo"></span><div class="or-hero-context"><div class="or-hero-company"><strong>Philips</strong><span class="or-hero-status">${chip(o.tier, tone(o.tier))}</span></div><span>${o.priorityContext ? 'Potential opportunity' : preview ? 'Linked opportunity' : 'Opportunity'}</span></div></div><h2 id="${preview ? 'paiDrawerTitle' : 'orDrawerTitle'}">${label(o.title)}</h2>${preview ? '' : `<p>${label(o.need)}</p>`}</header>`;

  const drawerMarkup = o => `<section class="or-drawer or-qa-drawer ${review.tab==='committee'?'is-committee':''}" ${review.contactSheet ? 'inert aria-hidden="true"' : ''} aria-labelledby="orDrawerTitle"><div class="or-inline-back-row opp-page-heading"><button class="or-inline-back pai-opp-detail-back" type="button" data-action="close">${icon('arrowL','sm')} ${label(review.backLabel || 'Back to opportunities')}</button></div>${opportunityHero(o)}<nav class="or-drawer-tabs" role="tablist" aria-label="Opportunity sections"><div class="seg or-tab-track"><button class="${review.tab === 'opportunity' ? 'on' : ''}" type="button" role="tab" aria-selected="${review.tab === 'opportunity'}" tabindex="${review.tab === 'opportunity' ? 0 : -1}" data-action="tab" data-tab="opportunity">${icon('target', 'xs')} Opportunity</button><button class="${review.tab === 'committee' ? 'on' : ''}" type="button" role="tab" aria-selected="${review.tab === 'committee'}" tabindex="${review.tab === 'committee' ? 0 : -1}" data-action="tab" data-tab="committee">${icon('users', 'xs')} Buying committee <span class="n">${o.priorityContext?'0':'4'}/4 roles</span></button></div></nav><div class="or-drawer-scroll">${review.tab === 'opportunity' ? review.view === 'signal' && o.signal ? signalView(o) : review.view === 'plan' ? planView(o) : opportunityView(o) : review.view === 'history' ? historyView(o) : review.view === 'profile' ? contactView(o) : committeeView(o)}</div><footer class="or-drawer-foot">${o.priorityContext?'':`<button class="btn ghost sm or-qa-remove" type="button" data-action="remove-opportunity">${icon('trash','sm')}Remove</button>`}<span role="status" aria-live="polite">${review.message&&!['refreshing','enriching'].includes(review.message)?label(review.message):'Philips · Account Intelligence'}</span></footer></section>`;
  // Fit against the actual remaining canvas after the inline profile has laid out.
  function fitHierarchyMap() {
    if(!review.mapAutoFit)return;
    const viewport=review.overlay?.querySelector('.or-qa-map-viewport'),map=review.overlay?.querySelector('.or-qa-map');
    if(!viewport||!map)return;
    map.style.zoom='1';
    const scale=Math.min(1,(viewport.clientWidth-8)/map.scrollWidth,(viewport.clientHeight-8)/map.scrollHeight);
    if(!Number.isFinite(scale)||scale<=0)return;
    review.mapZoom=Math.floor(scale*100)/100;
    map.style.zoom=String(review.mapZoom);
    viewport.scrollLeft=0;viewport.scrollTop=0;
    const label=review.overlay.querySelector('[data-map-zoom]');
    if(label)label.textContent=Math.round(review.mapZoom*100)+'%';
    drawCommitteeConnections();
  }
  // Match the QA committee's inferred person-to-person links. Other members
  // stay unconnected because QA has no reporting relationship for them.
  function drawCommitteeConnections() {
    const map=review.overlay?.querySelector('.or-qa-map');
    if(!map||typeof map.querySelector!=='function'||typeof map.querySelectorAll!=='function')return;
    map.querySelector('.or-committee-connectors')?.remove();
    const edges=review.opportunity?.id==='ultrasound'
      ?[['Neil Rauh','Gabor Bodo'],['Neil Rauh','Erik Kash']]
      :[];
    if(!edges.length)return;
    const scale=map.getBoundingClientRect().width/map.offsetWidth||1;
    const bounds=map.getBoundingClientRect();
    const point=(node,edge)=>{const r=node.getBoundingClientRect();return {x:(r.left+r.width/2-bounds.left)/scale,y:((edge==='top'?r.top:r.bottom)-bounds.top)/scale};};
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','or-committee-connectors');svg.setAttribute('viewBox',`0 0 ${map.offsetWidth} ${map.offsetHeight}`);
    svg.setAttribute('width',map.offsetWidth);svg.setAttribute('height',map.offsetHeight);
    const nodeFor=name=>[...map.querySelectorAll('[data-action="person"][data-name]')].find(el=>el.dataset.name===name)?.closest('.or-qa-node');
    for(const [sourceName,targetName] of edges){
      const source=nodeFor(sourceName),target=nodeFor(targetName);
      if(!source||!target)continue;
      const from=point(source,'bottom'),to=point(target,'top'),middle=(from.y+to.y)/2;
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',`M ${from.x} ${from.y} C ${from.x} ${middle}, ${to.x} ${middle}, ${to.x} ${to.y}`);
      svg.append(path);
    }
    if(svg.childNodes.length)map.prepend(svg);
  }
  function prepareProfileMap() {
    if(!review.person)review.mapBeforeProfile={zoom:review.mapZoom||1,autoFit:!!review.mapAutoFit};
    review.mapAutoFit=true;
  }
  function closeEmbeddedProfile() {
    const name=review.person;review.person='';
    if(review.mapBeforeProfile){review.mapZoom=review.mapBeforeProfile.zoom;review.mapAutoFit=review.mapBeforeProfile.autoFit;review.mapBeforeProfile=null;}
    paint(`[aria-label="Open profile for ${CSS.escape(name)}"]`);
  }
  function paint(focusSelector) {
    if (!review.overlay || !review.opportunity) return;
    const oldMap=review.overlay.querySelector('.or-qa-map-viewport');
    const mapPosition=[oldMap?.scrollLeft||0,oldMap?.scrollTop||0];
    const previousScroll=review.overlay.querySelector('.or-drawer-scroll')?.scrollTop||0;
    const previousContactScroll=review.sheetLayer?.querySelector('.or-contact-sheet-body')?.scrollTop||0;
    const hadSheet=!!review.sheetLayer;
    review.overlay.innerHTML=drawerMarkup(review.opportunity).replaceAll('src="assets/','src="../assets/');
    const scroll=review.overlay.querySelector('.or-drawer-scroll');if(scroll)scroll.scrollTop=previousScroll;
    const map=review.overlay.querySelector('.or-qa-map-viewport');if(map){map.scrollLeft=mapPosition[0];map.scrollTop=mapPosition[1];}
    review.sheetLayer?.remove();review.sheetLayer=null;
    if(review.contactSheet){
      const layer=currentDoc().createElement('div');layer.id='orContactPortal';layer.className='or-overlay or-contact-portal';
      const assets = new URL('assets/', document.baseURI).href;
      layer.innerHTML=contactSheetMarkup(review.opportunity).replaceAll('src="assets/', `src="${assets}`);
      currentDoc().body.append(layer);layer.addEventListener('click',handleClick);layer.addEventListener('keydown',handleKey);
      review.sheetLayer=layer;
      const body=layer.querySelector('.or-contact-sheet-body');if(body)body.scrollTop=previousContactScroll;
      if(!hadSheet){layer.classList.add('is-opening');setTimeout(()=>layer.classList.remove('is-opening'),240);}
    }
    if(focusSelector)(review.sheetLayer||review.overlay).querySelector(focusSelector)?.focus({preventScroll:true});
    fitHierarchyMap();
    if(!review.mapAutoFit&&typeof requestAnimationFrame==='function')requestAnimationFrame(drawCommitteeConnections);
  }
  function closeContactSheet() {
    const origin=review.contactOrigin,name=review.person;
    review.contactSheet=false;review.person='';review.message='';
    paint(origin==='card'?`[data-action="reach-contact"][data-name="${CSS.escape(name)}"]`:`[data-action="person"][data-name="${CSS.escape(name)}"]`);
  }
  function close(options={}) {
    if(!review.overlay)return;
    review.sheetLayer?.remove();review.sheetLayer=null;
    review.overlay.remove();review.overlay=null;review.contactSheet=false;
    const doc=pageDoc();const frame=doc.querySelector('#view>.native-people');if(frame)frame.hidden=false;
    review.person='';review.message='';review.onBack=null;review.backLabel='';
    if(options.history!==false){try{const url=new URL(window.top.location.href);if(url.searchParams.has('opportunity')){url.searchParams.delete('opportunity');window.top.history.replaceState(null,'',url);}}catch{}}
    review.trigger?.focus?.({preventScroll:true});
  }
  function back() {
    const onBack = review.onBack;
    close({ history: !onBack });
    onBack?.();
  }
  function open(id,tab='opportunity',options={}) {
    const o=findOpportunity(id);if(!o)return;
    close({history:false});
    const doc=pageDoc(),view=doc.querySelector('#view');if(!view)return;
    review.onBack=options.onBack;review.backLabel=options.backLabel;
    review.opportunity=o;review.reachPage=0;review.returnToOpportunity=false;
    review.tab=tab;review.view='map';review.person=tab==='committee'&&mappedPeople(o).includes(options.person)?options.person:'';review.checked=[];review.mapZoom=1;review.mapAutoFit=false;
    review.contactSheet=Boolean(review.person);
    if(review.contactSheet){review.profileTab='overview';review.contactOrigin='committee';}
    review.mapBeforeProfile=null;review.embeddedTab='context';review.search='';review.committeeSearch='';review.message='';
    review.trigger=document.activeElement;
    const frame=view.querySelector(':scope>.native-people');if(frame)frame.hidden=true;
    const styleId='opportunity-inline-style';for(const target of [doc,currentDoc()])if(!target.getElementById(styleId)){
      const link=target.createElement('link');link.id=styleId;link.rel='stylesheet';link.href=target===doc?'../opportunity-inline.css?v=16':'opportunity-inline.css?v=16';target.head.append(link);
    }
    review.overlay=doc.createElement('section');review.overlay.className='or-overlay or-inline-page';
    view.append(review.overlay);
    review.overlay.addEventListener('click',handleClick);review.overlay.addEventListener('input',handleInput);
    review.overlay.addEventListener('keydown',handleKey);
    if(options.history!==false){try{const url=new URL(window.top.location.href);url.searchParams.set('opportunity',id);window.top.history.pushState(null,'',url);}catch{}}
    paint(review.contactSheet?'[aria-label="Close contact details"]':'.or-inline-back');const pageWindow=doc.defaultView;pageWindow.scrollTo({top:pageWindow.scrollY+view.getBoundingClientRect().top-60,behavior:'instant'});
  }
  function handleClick(event) { const target = event.target.closest('[data-action]'); if (!target || !(review.overlay?.contains(target) || review.sheetLayer?.contains(target))) return; const o = review.opportunity, action = target.dataset.action; if (action === 'close') return back();
    if(action==='remove-opportunity'){const id=o.id;close();API.remove(id);return;}
    if(action==='close-embedded-profile'){if(review.contactSheet)return closeContactSheet();return closeEmbeddedProfile();}
    if(action==='embedded-tab'){const body=review.overlay.querySelector('.or-qa-profile-body');if(body)body.scrollTop=0;review.embeddedTab=target.dataset.tab;review.profileTab='overview';return paint(`[data-action="embedded-tab"][data-tab="${review.embeddedTab}"]`);}
    if(action==='node-stance'){review.person=target.dataset.name;review.contactOrigin='committee';review.contactSheet=true;review.profileTab='overview';paint('[aria-label="Close contact details"]');return;}
    if(action==='select-person'){const names=new Set(review.checked||[]);names.has(target.dataset.name)?names.delete(target.dataset.name):names.add(target.dataset.name);review.checked=[...names];return paint(`[data-action="select-person"][data-name="${CSS.escape(target.dataset.name)}"]`);}
    if(action==='select-all'){review.checked=(review.checked||[]).length===mappedPeople(o).length?[]:mappedPeople(o);return paint('[data-action="select-all"]');}
    if(action==='zoom-in'||action==='zoom-out'||action==='zoom-fit'){review.mapAutoFit=action==='zoom-fit';if(!review.mapAutoFit)review.mapZoom=Math.max(.15,Math.min(1.3,(review.mapZoom||1)+(action==='zoom-in'?.1:-.1)));return paint(`[data-action="${action}"]`);}
    if(action==='reset-map'){review.mapZoom=1;review.mapAutoFit=false;review.mapBeforeProfile=null;review.person='';review.checked=[];review.committeeSearch='';return paint('[data-action="reset-map"]');}
    if(action==='auto-map'){review.message='All available roles are mapped. Review suggested people before adding them.';return paint('[data-action="auto-map"]');}
    if(action==='committee-segment'){const names=review.checked||[],ids=names.map(name=>{let c=paperAISharedSegmentContact(name);if(!c){c={...PEOPLE[name],name,id:_cid++,acct:'philips',verified:false};CONTACTS.push(c);}return c.id;});if(ids.length){close();window.SproutsSegments.picker({kind:'people',ids});}return;}
    if(action==='committee-message'){const names=[...(review.checked||[])];if(names.length){close();window.AccountMessage.open(names);}return;}
    if(action==='clear-committee-search'){review.committeeSearch='';return paint('[data-committee-search]');}
    if(action==='profile-linkedin'){const url=PEOPLE[review.person]?.linkedin;if(url)window.open(url,'_blank','noopener,noreferrer');return;}
    if(action==='profile-tab'){review.profileTab=target.dataset.tab;review.sheetLayer.querySelector('.or-contact-sheet-body').scrollTop=0;return paint(`[role="tab"][data-tab="${review.profileTab}"]`);}
    if(action==='committee-context'){review.contactSheet=false;review.tab='committee';review.view='map';review.message='';paint(`[data-action="person"][data-name="${CSS.escape(review.person)}"]`);review.overlay.querySelector('.or-qa-map-viewport')?.scrollIntoView({block:'nearest'});return;}
    if(action==='contact-opportunity'){const selected=OPPORTUNITIES.find(item=>item.id===target.dataset.id);review.contactSheet=false;review.opportunity=selected;review.tab='opportunity';review.view='map';review.message='';return paint('.or-close');}
 if (action === 'tab') { review.overlay.querySelector('.or-drawer-scroll').scrollTop = 0; review.returnToOpportunity = false; review.tab = target.dataset.tab; review.view = 'map'; review.person = ''; review.checked=[]; review.message = ''; return paint(`[data-tab="${review.tab}"]`); } if (action === 'reach-page') { const maxPage = Math.ceil(outreachPeople(o).length / 2) - 1; review.reachPage = Math.max(0, Math.min(maxPage, review.reachPage + Number(target.dataset.direction))); const direction = review.reachPage === maxPage ? '-1' : review.reachPage === 0 ? '1' : target.dataset.direction; return paint(`[data-action="reach-page"][data-direction="${direction}"]`); } if (action === 'close-contact-sheet') return closeContactSheet(); if (action === 'reach-contact') { review.person = target.dataset.name; review.contactSheet = true; review.profileTab='overview'; review.embeddedTab='context'; review.contactOrigin = 'card'; review.message = ''; return paint('[aria-label="Close contact details"]'); } if (action === 'person') { review.person = target.dataset.name; review.contactOrigin='committee'; review.contactSheet=true; review.profileTab='overview'; review.message=''; return paint('[aria-label="Close contact details"]'); } if (action === 'map' || action === 'discover') { review.view = action; review.person = ''; return paint(`[data-action="${action}"]`); } if (action === 'signal' && o.signal) { review.overlay.querySelector('.or-drawer-scroll').scrollTop = 0; review.view = 'signal'; return paint('.or-back'); } if (action === 'back') { review.view = 'map'; return paint('[data-action="signal"]'); } if (action === 'history') { review.overlay.querySelector('.or-drawer-scroll').scrollTop = 0; review.view = 'history'; return paint('.or-back'); } if (action === 'back-committee') { review.view = 'map'; return paint('[data-action="history"]'); } if (action === 'add-person') { const name = target.dataset.name; if (!review.mapped[o.id]) review.mapped[o.id] = []; if (!review.mapped[o.id].includes(name)) { review.mapped[o.id].push(name); log(o, `${name} added to the buying committee`); } review.view = 'map'; review.committeeSearch = ''; review.person = ''; review.message = `${name} added to the buying committee.`; const addedSelector = `[data-action="person"][data-name="${CSS.escape(name)}"]`; paint(addedSelector); review.overlay.querySelector(addedSelector)?.scrollIntoView({block:'nearest',inline:'nearest'}); return; } if (action === 'stance') { const stanceKey = `${o.id}:${review.person}`, before = review.stance[stanceKey] || 'Unknown', after = target.dataset.value; if (before !== after) { review.stance[stanceKey] = after; log(o, `${review.person}: stance changed from ${before} to ${after}`); } return paint(`[data-action="stance"][data-value="${after}"]`); } if (action === 'refresh') { if (review.message === 'refreshing') return; review.message = 'refreshing'; paint('[data-action="refresh"]'); setTimeout(() => { if (!review.overlay) return; review.message = 'Committee checked. No membership changes found.'; paint('[data-action="refresh"]'); }, 850); return; } if (action === 'enrich') {if(review.message==='enriching')return;const field=target.dataset.field||'email',name=review.person;review.enrichingField=field;review.message='enriching';paint();setTimeout(()=>{review.enrichment[`${name}:${field}`]='not-found';if(!review.overlay||review.person!==name)return;review.message=`No verified ${field==='email'?'email':'phone number'} found in this attempt.`;paint(review.contactSheet&&review.profileTab!=='overview'?`[role="tab"][data-tab="${review.profileTab}"]`:`[data-action="enrich"]${review.contactSheet?`[data-field="${field}"]`:''}`);},850);return;} if (action === 'contact' && review.tab==='committee') { review.contactSheet=true;review.contactOrigin='committee';review.profileTab='overview';return paint('[aria-label="Close contact details"]'); } if (action === 'contact') { review.contactSheet = true; review.profileTab='overview'; review.contactOrigin = 'committee'; review.message = ''; return paint('[aria-label="Close contact details"]'); } if (action === 'back-profile') { if (review.returnToOpportunity) { review.returnToOpportunity = false; review.tab = 'opportunity'; review.view = 'map'; return paint(`[data-action="reach-contact"][data-name="${CSS.escape(review.person)}"]`); } review.view = 'map'; return paint(`[data-action=\"person\"][data-name=\"${CSS.escape(review.person)}\"]`); } if (action === 'pursuit') { review.tab = 'opportunity'; review.view = 'plan'; review.overlay.querySelector('.or-drawer-scroll').scrollTop = 0; return paint('.or-back'); } if (action === 'back-plan') { review.view = 'map'; return paint('[data-action="pursuit"]'); } }
  function handleInput(event) { if(event.target.matches('[data-committee-search]')){review.committeeSearch=event.target.value;const list=review.overlay.querySelector('.or-bc-roster-list');const template=currentDoc().createElement('template');template.innerHTML=committeeView(review.opportunity);list.innerHTML=template.content.querySelector('.or-bc-roster-list').innerHTML;list.scrollTop=0;return;} if (event.target.matches('[data-discover-search]')) { review.search = event.target.value; const start = event.target.selectionStart; paint('[data-discover-search]'); const input = review.overlay.querySelector('[data-discover-search]'); if (input) { input.value = review.search; if(input.type!=='search')input.setSelectionRange(start,start); } } }
  function handleKey(event) { if(review.contactSheet&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)&&event.target.matches('[data-action="profile-tab"]')){event.preventDefault();const tabs=[...review.sheetLayer.querySelectorAll('[role="tab"][data-action="profile-tab"]:not([disabled])')],i=tabs.indexOf(event.target),next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:tabs.length-1))%tabs.length;tabs[next].click();return;} if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && event.target.matches('[role="tab"]')) { event.preventDefault(); const tabs = [...event.target.closest('[role="tablist"]').querySelectorAll('[role="tab"]')]; tabs[(tabs.indexOf(event.target) + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].click(); return; } if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (review.contactSheet) closeContactSheet(); else if(review.tab==='committee'&&review.person){closeEmbeddedProfile();} else back(); return; } if (event.key !== 'Tab' || !review.contactSheet) return; const focusRoot = review.sheetLayer.querySelector('.or-contact-sheet'); const focusable = [...focusRoot.querySelectorAll('button:not([disabled]),a[href],input:not([disabled])')].filter(el => el.offsetParent !== null); if (!focusable.length) return; const first = focusable[0], last = focusable[focusable.length - 1]; if (event.shiftKey && currentDoc().activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && currentDoc().activeElement === last) { event.preventDefault(); first.focus(); } }
  const API = {
    open,
    preview(id) {
      const opportunity = findOpportunity(id);
      if (!opportunity) return null;
      const committee = previewCommittee(opportunity);
      return {
        title: opportunity.title,
        header: opportunityHero(opportunity, true),
        tabs: committee.tabs,
        body: `<div id="priority-panel-opportunity" role="tabpanel" aria-labelledby="priority-tab-opportunity">${opportunitySummary(opportunity, { preview: true })}</div>
          <div id="priority-panel-committee" role="tabpanel" aria-labelledby="priority-tab-committee" hidden>${committee.body}</div>`
      };
    },
    prioritySuggestions(title) {
      return priorityIdeas.filter(idea => idea.priorityContext.title === title);
    },
    priorityRelationships() {
      const priorities = new Map();
      for (const opportunity of OPPORTUNITIES) {
        for (const { title, rank, status } of opportunity.priorities) {
          if (!priorities.has(title)) priorities.set(title, {
            title, rank, links: [],
            sources: rank === 1 ? [['Philips Investor Relations', 'Company results · '+SOURCES.strategy.date, 'Context for Philips’s 2026–2028 growth strategy.', SOURCES.strategy.url]] : []
          });
          priorities.get(title).links.push({ id: opportunity.id, title: opportunity.title, tier: opportunity.tier, status, summary: opportunity.prioritySummary || opportunity.need });
        }
      }
      return [...priorities.values()].sort((a, b) => a.rank - b.rank);
    },
    clear() {Object.assign(FILTERS,FILTER_DEFAULTS);closePop();updateResults();},
    refreshList(){renderPaperAIPage();},
    search(value){FILTERS.query=value;updateResults();},
    tier(value){FILTERS.tier=value;document.querySelectorAll('.or-tiers button').forEach(button=>{const on=button.textContent.trim().startsWith(value);button.classList.toggle('on',on);button.setAttribute('aria-pressed',String(on));});updateResults();},
    setFilter(key,value){FILTERS[key]=value;updateResults();},
    toggleFilter(key,index,checked){const value=FILTER_GROUPS.find(g=>g[0]===key)?.[2][index]?.[0];if(!value)return;const values=selections(key).filter(v=>v!==value);if(checked)values.push(value);FILTERS[key]=values;updateResults();},
    removeFilter(key,index){FILTERS[key]=selections(key).filter((_,i)=>i!==index);updateResults();},
    setMatch(value){FILTERS.match=value;updateResults();},
    filters(){closePop();LIST.rail=!LIST.rail;renderPaperAIPage();requestAnimationFrame(()=>document.querySelector(LIST.rail?'#orFilterRail .fr-collapse':'#orFiltersButton')?.focus({preventScroll:true}));},
    searchFilters(value){LIST.railQuery=value;document.getElementById('orRailLibrary').innerHTML=railLibrary();},
    fieldMenu(event,key){
      if(key==='geography')return popover(event.currentTarget,'<div class="pop-head">Geography</div><div class="fr-empty">No geography recorded.</div>',248);
      window.PersistentFilters.open(event,()=>({label:key==='match'?'Product matching':FILTER_GROUPS.find(g=>g[0]===key)[1]+' is',multiple:true,options:key==='match'?[['any','Any product that fits'],['lead','Lead product only']].map(([value,text])=>({label:text,on:FILTERS.match===value,select:()=>API.setMatch(value)})):FILTER_GROUPS.find(g=>g[0]===key)[2].map(([value],i)=>({label:key==='fit'?value+' fit':value==='Recent'?'Recent event':value,on:selections(key).includes(value),select:()=>API.toggleFilter(key,i,!selections(key).includes(value))}))}));
    },
    saveFilters(){if(!filterCount())return toast('Add a filter first. There’s nothing to save yet.');const snapshot=JSON.parse(JSON.stringify(FILTERS));closePop();window.SproutsUI.openForm({title:'Save this set',description:'Give these filters a name so you can reuse them.',size:'standard',submitLabel:'Save',footerNote:'Saved for this prototype session.',fields:[{key:'name',label:'Set name',required:true,value:'',placeholder:'e.g. High-fit opportunities'}],onSubmit:values=>{LIST.saved.push({name:values.name.trim(),filters:snapshot});renderPaperAIPage();toast('Filter set saved. Find it under Saved in the Filters panel.');}});},
    applySaved(index){const set=LIST.saved[index];if(!set)return;Object.assign(FILTERS,JSON.parse(JSON.stringify(set.filters)));renderPaperAIPage();},
    askFilters(){closePop();LIST.refining=true;openPane(true);S.nlScope={mode:'refine'};setCtx('Narrow opportunities','');pushSavant('How should I narrow these opportunities? Describe a product, fit, timing, department, evidence or buying committee coverage.',{followups:[{label:'High fit',fn:"refineFromChip('high fit')"},{label:'Linked to a strategic priority',fn:"refineFromChip('linked to a strategic priority')"}]});nudgeComposer('Describe how to narrow these opportunities');},
    actions(event,id){popover(event.currentTarget,`<button class="pop-item" onclick="OpportunityReview.remove('${id}')">${icon('x','sm')} Remove</button>`,180);},
    remove(id){LIST.removed.add(id);LIST.lastRemoved=id;closePop();renderPaperAIPage();},
    undoRemove(){LIST.removed.delete(LIST.lastRemoved);LIST.lastRemoved=null;renderPaperAIPage();},
    menu(event,key){window.PersistentFilters.open(event,()=>({label:'Sort',multiple:true,options:(MENU[key]||[]).map(value=>({label:value,on:FILTERS[key]===value,select:()=>API.setFilter(key,value)}))}));}

  };
  function updateResults(){
    const root=document.querySelector('.or-workspace');if(!root)return;
    root.querySelector('#orResults').innerHTML=results();root.querySelector('#orCount').textContent=countText();
    root.querySelectorAll('.or-tiers .seg button').forEach(button=>{const on=button.textContent.trim().startsWith(FILTERS.tier);button.classList.toggle('on',on);button.setAttribute('aria-pressed',String(on));});
    const search=root.querySelector('[aria-label="Search opportunities"]');if(search&&search.value!==FILTERS.query)search.value=FILTERS.query;
    const count=root.querySelector('#orFilterCount');count.textContent=filterCount();count.hidden=!filterCount();
    const chips=root.querySelector('#orApplied');chips.innerHTML=filterChips();chips.hidden=!filterCount();
    const summary=root.querySelector('#orRailSummary');if(summary)summary.innerHTML=railSummary();
    const applied=root.querySelector('#orRailApplied');if(applied){applied.hidden=!filterCount();root.querySelector('#orRailChips').innerHTML=filterChips();}
    const sort=root.querySelector('[onclick="OpportunityReview.menu(event,\'sort\')"]');if(sort)sort.innerHTML=icon('sort','sm')+' Sort: '+label(FILTERS.sort)+' '+icon('chevD','xs');
  }
  // Keep natural-language refinement owned by this list; GS retains its own store.
  if(typeof refineCommit==='function'){
    const originalRefine=refineCommit,originalUndo=undoChips;
    refineCommit=function(query){if(!LIST.refining||!document.querySelector('.or-workspace'))return originalRefine(query);const text=String(query).toLowerCase(),matches=FILTER_GROUPS.flatMap(([key,title,values])=>values.filter(([value])=>text.includes((key==='fit'?value+' fit':value).toLowerCase())).map(([value])=>({key,title,value})));if(!matches.length)return null;LIST.undoFilters=JSON.parse(JSON.stringify(FILTERS));matches.forEach(({key,value})=>{FILTERS[key]=[...new Set([...selections(key),value])];});updateResults();return {after:filtered().length,labels:matches.map(m=>m.title+' is '+m.value)};};
    undoChips=function(){if(LIST.undoFilters&&document.querySelector('.or-workspace')){Object.assign(FILTERS,LIST.undoFilters);LIST.undoFilters=null;return updateResults();}return originalUndo();};
  }
  if(typeof window.addEventListener==='function')window.addEventListener('resize',()=>requestAnimationFrame(()=>review.mapAutoFit?fitHierarchyMap():drawCommitteeConnections()));
  if(typeof document.addEventListener==='function')document.addEventListener('keydown',event=>{if(event.key==='Escape'&&event.target.closest?.('#orFilterRail')&&!document.querySelector('#popRoot .pop')){event.preventDefault();API.filters();}});

  // The browser Back/Forward stack follows the internal opportunity page.
  try{window.top.addEventListener('popstate',()=>{
    const id=new URL(window.top.location.href).searchParams.get('opportunity');
    if(!id&&review.overlay)close({history:false});
    else if(id&&(!review.overlay||id!==review.opportunity?.id))open(id,'opportunity',{history:false});
  });}catch{}
  const leaveOpportunityPage=()=>{
    if(!review.overlay)return;
    close({history:false});
    try{const url=new URL(window.top.location.href);url.searchParams.delete('opportunity');window.top.history.replaceState(null,'',url);}catch{}
  };
  try{pageDoc().addEventListener('click',event=>{
    const route=event.target.closest('[data-ai02-view]');
    if(route)leaveOpportunityPage();
  },true);
    if(currentDoc()!==pageDoc())currentDoc().addEventListener('click',event=>{
      if(event.target.closest('#nav .nv-item'))leaveOpportunityPage();
    },true);
  }catch{}
  window.OpportunityReview = API;
  // A fresh visit starts at the opportunity list, even if an old preview URL
  // still carries a detail parameter. An in-session Back/Forward remains live.
  try{const url=new URL(window.top.location.href);if(url.searchParams.has('opportunity')){
    url.searchParams.delete('opportunity');window.top.history.replaceState(null,'',url);
  }}catch{}

  if (PAPER_AI.open && PAPER_AI.tab === 'opportunities') renderPaperAIPage();
  const previousOpen = window.openPaperOpportunityDetail;
  window.openPaperOpportunityDetail = function(kind, title, ...args) { if (kind === 'potential') { const o = OPPORTUNITIES.find(item => item.title === title); if (o) return open(o.id); } return previousOpen.call(this, kind, title, ...args); };
})();
