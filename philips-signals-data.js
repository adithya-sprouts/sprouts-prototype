/* Public evidence with seller recommendations and seeded workspace history. */
const PHILIPS_Q3_2026_RESULTS = 'https://www.philips.com/a-w/about/news/archive/corpcomms/news/press/2026/philips-third-quarter-results-2026';
const PHILIPS_SIGNALS = [
  {
    id: 'alturion-launch',
    headline: 'Philips launches Alturion in the US and Europe',
    company: 'Philips Ultrasound',
    title: 'Alturion launch and commercial availability',
    scope: 'The launch, cleared markets, and buyer segments for Alturion.',
    category: 'Product Launch',
    direction: 'positive',
    relevance: 'Direct',
    finding: ['Philips introduced Alturion for ', 'high-volume ultrasound teams', ' in the US and Europe.'],
    nextStep: 'Start outreach with high-volume imaging departments in both markets.',
    overviewContext: ['The FDA cleared Alturion on June 29. Philips announced the launch on July 8 and highlighted ', 'transducer compatibility with EPIQ Elite and Affiniti', ' for hospitals with existing Philips fleets.'],
    updated: '2026-11-03',
    confidence: 'High',
    assessment: 'The FDA record confirms US clearance, and Philips names the launch markets and target settings. Philips reported strong customer demand in Q3. Unit volumes and individual account uptake were undisclosed.',
    timeline: [
      ['Jun 29, 2026', 'The FDA granted 510(k) clearance for the Alturion series.'],
      ['Jul 8, 2026', 'Philips announced availability in the US and Europe.'],
      ['Nov 3, 2026', 'Philips cited Alturion among its products seeing strong customer demand.']
    ],
    history: [
      ['2026-11-03', 'file-check', 'Demand commentary added', 'Philips named Alturion in its quarterly discussion of demand for new products.'],
      ['2026-07-08', 'link', 'Launch markets confirmed', 'Philips named the US and Europe in its announcement and described the high-volume use case.'],
      ['2026-06-29', 'files', 'FDA clearance recorded', 'The clearance identified the Alturion series as substantially equivalent to its predicate device.'],
      ['2026-06-29', 'target', 'Tracking started', 'Tracking began for launch timing and availability after US clearance.']
    ],
    sources: [
      ['Philips Newsroom', 'Launch announcement · Jul 8, 2026', 'Names the US and Europe as launch markets and explains the high-volume use case.', 'https://www.usa.philips.com/a-w/about/news/archive/standard/news/press/2026/philips-introduces-alturion-ultrasound-system-with-ai-powered-workflows-for-high-volume-clinical-environments.html', true, 'Confirms the US and Europe launch and high-volume focus.'],
      ['US FDA', '510(k) clearance · Jun 29, 2026', 'Confirms US clearance for the Alturion series under K260667.', 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K260667', true, 'Records Alturion’s US clearance.'],
      ['Philips Investor Relations', 'Q3 results · Nov 3, 2026', 'Names Alturion among new products seeing strong customer demand.', PHILIPS_Q3_2026_RESULTS, true, 'Notes strong demand for Alturion.'],
      ['Philips Newsroom', 'Portfolio announcement · Jun 2, 2026', 'Covers the Elevate Plus upgrade for EPIQ Elite and Affiniti.', 'https://www.usa.philips.com/a-w/about/news/archive/standard/news/press/2026/philips-receives-fda-510k-clearance-for-elevate-plus-for-epiq-elite-and-affiniti-delivering-ai-advancements-in-general-imaging-ultrasound.html', false]
    ],
    dealConsiderations: [
      ['Ultrasound sales', 'The launch gives Philips a reason to engage high-volume departments and existing EPIQ Elite or Affiniti sites.', 'target', 'positive', 'Start with a shortlist of hospitals in the US or Europe and agree which can take a demo.'],
      ['Fleet expansion', 'Shared transducers give installed-base accounts a reason to consider adding Alturion.', 'panel-top', 'positive', 'Verify compatibility and the customer’s replacement cycle before proposing a fleet plan.']
    ]
  },
  {
    id: 'productivity-target',
    headline: 'Philips keeps its €1.5B savings target',
    company: 'Royal Philips',
    title: 'Productivity plan and vendor business cases',
    scope: 'Group productivity targets and implications for proving commercial value.',
    category: 'Operations & Efficiency',
    direction: 'neutral',
    relevance: 'Related',
    finding: ['Philips reported ', '€427M in net savings through Q3', ' and kept its €1.5B target for 2026–28.'],
    nextStep: 'Ask what time or spend a commercial pilot must save to earn approval.',
    overviewContext: ['The February plan set a group-wide target. Q3 added ', '€170M in quarterly net savings', '. Those figures establish a corporate priority. The ultrasound campaign’s budget and approval criteria are unknown.'],
    updated: '2026-11-03',
    confidence: 'High',
    assessment: 'The original target and the reported savings are directly documented. The effect on this seller’s opportunity depends on what Philips’ commercial team plans to fund.',
    timeline: [
      ['Feb 10, 2026', 'Philips announced its 2026–28 productivity target at Capital Markets Day.'],
      ['Nov 3, 2026', 'Philips reported €427M in net savings year to date and said it remained on track.']
    ],
    history: [
      ['2026-11-03', 'file-check', 'Savings progress reviewed', 'The Q3 update put year-to-date net savings at €427M.'],
      ['2026-11-03', 'link', 'Q3 results added', 'Philips confirmed the same 2026–28 target.'],
      ['2026-02-10', 'target', 'Tracking started', 'Philips published the new three-year target at Capital Markets Day.']
    ],
    sources: [
      ['Philips Investor Relations', 'Q3 results · Nov 3, 2026', 'Reports €427M in year-to-date net savings and confirms progress toward €1.5B.', PHILIPS_Q3_2026_RESULTS, true, 'Reports savings progress and confirms the target.'],
      ['Philips Investor Relations', 'Capital Markets Day transcript · Feb 10, 2026', 'Explains the original three-year program and its priorities.', 'https://www.philips.com/c-dam/corporate/about-philips/investors/calendar/2026/CMD_2026_Transcript.pdf', true, 'Sets out the original three-year productivity program.']
    ],
    dealConsiderations: [
      ['Launch-campaign budget', 'A focused pilot could make the business case easier to evaluate against Philips’ productivity goals.', 'target', 'neutral', 'Agree on a baseline for campaign preparation time and what improvement would justify rollout.']
    ]
  },
  {
    id: 'skylight-introduction',
    headline: 'Philips introduces Skylight for ultrasound fleets',
    company: 'Philips Ultrasound',
    title: 'Skylight Device Manager availability and fleet fit',
    scope: 'US launch, supported equipment, and operational buyers for Skylight.',
    category: 'Technology Change',
    direction: 'positive',
    relevance: 'Direct',
    finding: ['Skylight lets US imaging teams ', 'track usage across compatible ultrasound fleets', '.'],
    nextStep: 'Prioritize US systems with multiple sites and a compatible Philips fleet.',
    overviewContext: ['On Nov 18, Philips introduced Skylight in the US through OneSpace and announced an RSNA showcase. The buying conversation extends to ', 'imaging operations and clinical engineering', ' because Skylight supports fleet and service planning.'],
    updated: '2026-11-18',
    confidence: 'High',
    assessment: 'Philips confirms US availability and publishes a device compatibility list. Check each prospect’s models and software versions before assuming it can use Skylight.',
    timeline: [
      ['Nov 18, 2026', 'Philips introduced Skylight Device Manager and confirmed US availability.'],
      ['RSNA 2026', 'Philips announced plans to showcase Skylight in Chicago.']
    ],
    history: [
      ['2026-11-18', 'file-check', 'Availability and fleet fit reviewed', 'US availability was confirmed. Eligibility depends on the equipment and software at each site.'],
      ['2026-11-18', 'link', 'Supported systems added', 'The Philips compatibility list was added for account qualification.'],
      ['2026-11-18', 'target', 'Tracking started', 'The Skylight announcement opened a new conversation about ultrasound fleet operations.']
    ],
    sources: [
      ['Philips Newsroom', 'Product announcement · Nov 18, 2026', 'Confirms US availability, the OneSpace access path, and the planned RSNA showcase.', 'https://www.usa.philips.com/a-w/about/news/archive/standard/news/press/2026/philips-introduces-skylight-device-manager-to-turn-ultrasound-data-into-operational-intelligence.html', true, 'Confirms US availability and the planned RSNA showcase.'],
      ['Philips Healthcare', 'Compatibility list', 'Lists the supported ultrasound systems and minimum software versions.', 'https://www.usa.philips.com/healthcare/support/skylight-supported-systems', true, 'Lists eligible systems and software versions.']
    ],
    dealConsiderations: [
      ['Ultrasound installed-base expansion', 'Skylight gives Philips a way to engage customers with ultrasound fleets across several sites.', 'panel-top', 'positive', 'Pair imaging operations with clinical engineering and confirm fleet compatibility before outreach.']
    ]
  },
  {
    id: 'ultrasound-shipment-delays',
    headline: 'Ultrasound shipment delays push back Philips sales',
    company: 'Philips Ultrasound',
    title: 'Ultrasound shipment delays and sales timing',
    scope: 'Reported shipment delays and implications for forecasting and campaign timing.',
    category: 'Delivery & Timing',
    direction: 'negative',
    relevance: 'Direct',
    finding: ['Philips expects affected ultrasound sales in ', 'Q4 2026 and early 2027', ' after Q3 shipment delays.'],
    nextStep: 'Confirm ship dates before timing outreach around installations.',
    overviewContext: ['Philips attributed the delays to manufacturing process improvements and said production began ramping up late in Q3. ', 'The update covers ultrasound as a business', '. It gives no schedule by model or customer.'],
    updated: '2026-11-03',
    confidence: 'High',
    assessment: 'Philips directly attributes part of the Precision Diagnosis sales decline to ultrasound timing and explains the delays on the earnings call. The timing given is management’s expectation.',
    timeline: [
      ['Late Q3 2026', 'Philips says production started ramping up after shipment delays.'],
      ['Nov 3, 2026', 'Management said affected sales were expected in Q4 2026 and early 2027.']
    ],
    history: [
      ['2026-11-03', 'file-check', 'Sales timing assessed', 'The evidence confirms a business-wide delay. Account and model timelines need qualification.'],
      ['2026-11-03', 'link', 'Earnings call added', 'The CFO gave the cause of the delays and the expected timing of affected sales.'],
      ['2026-11-03', 'target', 'Tracking started', 'The Q3 results flagged ultrasound sales timing as a drag on Precision Diagnosis.']
    ],
    sources: [
      ['Philips Investor Relations', 'Q3 earnings call · Nov 3, 2026', 'Explains the shipment delays and gives the expected timing of affected sales.', 'https://www.results.philips.com/app/uploads/2026/11/philips-third-quarter-results-2026-transcript.pdf#page=6', true, 'Explains the delays and the expected timing of sales.'],
      ['Philips Investor Relations', 'Q3 results · Nov 3, 2026', 'Identifies ultrasound timing as a contributor to the Precision Diagnosis sales decline.', PHILIPS_Q3_2026_RESULTS, true, 'Identifies the impact on Precision Diagnosis sales.']
    ],
    dealConsiderations: [
      ['Ultrasound sales', 'Some target accounts may need a different installation window. The company update does not identify affected accounts.', 'truck', 'negative', 'Confirm availability by model and market before setting launch or installation dates.'],
      ['Alturion awareness campaign', 'The product launch still gives reps a reason to start discovery with high-volume accounts.', 'target', 'neutral', 'Invite prospects to a demo or planning call and reserve delivery commitments for confirmed slots.']
    ]
  }
];
