// A full, realistic answer for the --panel screenshots. One thin card can't show
// whether a page of results reads well. The scenario is the homepage's own drug example.
// Statute wording and penalties follow src/lib/criminalCodeData.js, civilLawData.js and
// charterData.js; both cases are real Supreme Court of Canada decisions.
import { EXAMPLE_SCENARIOS } from '../src/lib/exampleScenarios.js';
import { analyzeResponse, retrievalMeta } from '../tests/e2e/helpers/analyzeFixture.js';

export const PANEL_SCENARIO = EXAMPLE_SCENARIOS.find((s) => s.label === 'Drug trafficking').text;

const CASE_LAW = [
  {
    citation: 'R v Harrison, 2009 SCC 34',
    title: 'R v Harrison',
    court: 'SCC',
    year: '2009',
    summary:
      'Police stopped a rental car without reasonable grounds and found 35 kg of cocaine in a warrantless search. The Court excluded the evidence because the officer’s conduct was a serious breach.',
    matched_content: 'Warrantless vehicle search that turned up cocaine; exclusion under s. 24(2).',
  },
  {
    citation: 'R v Grant, 2009 SCC 32',
    title: 'R v Grant',
    court: 'SCC',
    year: '2009',
    summary:
      'Sets the three-part test for excluding evidence obtained through a Charter breach under s. 24(2).',
    matched_content: 'Test for excluding evidence after an unlawful search or detention.',
  },
];

export const PANEL_ANALYZE = analyzeResponse({
  summary:
    'Police stopped a person and, without a warrant, searched a vehicle and found 50 grams of packaged cocaine, a scale and $3,000 in cash.',
  criminal_code: [
    {
      citation: 's. 354(1)',
      summary:
        'Possession of property obtained by crime. The $3,000 may be alleged to be proceeds of drug sales.',
      matched_section: 'Possession of cash believed to come from an indictable offence.',
    },
  ],
  case_law: CASE_LAW,
  civil_law: [
    {
      citation: 'CDSA s. 5(2)',
      summary:
        'Possession for the purpose of trafficking. The packaging, scale and cash are the usual evidence of purpose.',
      matched_section: 'Cocaine in individual baggies, with a scale and cash.',
    },
  ],
  charter: [
    {
      citation: 's. 8',
      summary: 'Protects against unreasonable search or seizure.',
      matched_section: 'The vehicle was searched without a warrant, so the Crown must justify it.',
    },
    {
      citation: 's. 24(2)',
      summary: 'Lets a court exclude evidence obtained through a Charter breach.',
      matched_section: 'If the search was unlawful, the cocaine could be excluded.',
    },
  ],
  analysis:
    'The packaging, scale and cash support possession for the purpose of trafficking rather than simple possession. The main defence issue is whether the warrantless vehicle search was lawful. If it was not, the defence can ask the court to exclude the drugs under s. 24(2).',
  suggestions: [
    {
      type: 'canlii',
      label: 'Warrantless vehicle search - s. 8',
      term: '"warrantless search" AND vehicle AND "s. 8" AND "reasonable grounds"',
    },
    {
      type: 'canlii',
      label: 'Possession for the purpose - CDSA s. 5',
      term: 'cocaine AND "CDSA s. 5" AND possession AND purpose',
    },
    {
      type: 'canlii',
      label: 'Exclusion of evidence - s. 24(2)',
      term: '"s. 24(2)" AND "exclusion of evidence" AND vehicle',
    },
  ],
});

export const PANEL_NO_CASES = {
  ...PANEL_ANALYZE,
  case_law: [],
  meta: retrievalMeta([]),
};

const CHARTER_URL = 'https://laws-lois.justice.gc.ca/eng/const/page-15.html';
export const PANEL_VERIFY = {
  's. 354(1)': {
    status: 'verified',
    url: 'https://laws-lois.justice.gc.ca/eng/acts/c-46/section-354.html',
    title: 'Possession of property obtained by crime',
    severity: 'Hybrid',
    maxPenalty:
      '10 years indictable, or summary conviction available, if the property is a testamentary instrument or worth more than $5,000; 2 years indictable, or summary conviction available, if $5,000 or less (s. 355).',
    paragraphChecked: false,
  },
  // One checked case and one that could not be checked, so both badges show.
  'R v Harrison, 2009 SCC 34': {
    status: 'verified',
    url: 'https://www.canlii.org/en/ca/scc/doc/2009/2009scc34/2009scc34.html',
  },
  'R v Grant, 2009 SCC 32': {
    status: 'unverified',
    searchUrl: 'https://www.canlii.org/en/#search/text=2009%20SCC%2032',
  },
  'CDSA s. 5(2)': {
    status: 'verified',
    url: 'https://laws-lois.justice.gc.ca/eng/acts/c-38.8/section-5.html',
    title: 'Trafficking in substance',
    statute: 'Controlled Drugs and Substances Act',
    jurisdiction: 'Federal',
    severity: 'Hybrid',
    maxPenalty: 'Varies by circumstances; up to life imprisonment; summary conviction available',
    paragraphChecked: false,
  },
  'Charter s. 8': {
    status: 'verified',
    url: CHARTER_URL,
    title: 'Search or seizure',
    part: 'Legal Rights',
  },
  'Charter s. 24(2)': {
    status: 'verified',
    url: CHARTER_URL,
    title: 'Exclusion of evidence',
    part: 'Enforcement',
    paragraphChecked: true,
  },
};

export const PANEL_CASE_SUMMARY = {
  facts:
    'An officer in Ontario stopped a rental car without reasonable grounds, arrested the driver for driving while suspended, and searched the vehicle. He found 35 kg of cocaine.',
  held: 'The evidence was excluded and the accused was acquitted.',
  ratio:
    'Reliable and important evidence can still be excluded under s. 24(2) when the police conduct shows a serious disregard for Charter rights.',
  keyQuote: null,
  significance:
    'Decided with R v Grant, it applies the three-part s. 24(2) test to a vehicle stop.',
};
