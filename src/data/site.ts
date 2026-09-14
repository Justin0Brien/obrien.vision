/** Single source of truth for the facts that appear across several pages. */
export const site = {
  name: "Justin O'Brien",
  domain: 'obrien.vision',
  url: 'https://obrien.vision',
  email: 'justin@obrien.vision',
  role: 'Psychologist, academic and AI consultant',
  positioning:
    'I work on the responsible use of artificial intelligence in higher education — particularly in assessment, academic integrity and institutional governance.',
  interest:
    'and on the gap between technological promise and institutional reality',
  linkedin: 'https://www.linkedin.com/in/justin08rien',
  github: 'https://github.com/Justin0Brien',
} as const;

export const book = {
  title: 'Regulated to Fail',
  subtitle: 'Why British Universities Cannot Be Saved by the Rules That Broke Them',
  year: 2026,
  publisher: 'RTF Press, London',
  isbn: '978-1-0676223-1-2',
  isbnEbook: '978-1-0676223-2-9',
  pages: 305,
  site: 'https://regulatedtofail.com',
  blurb:
    'How did a university system containing so much expertise, evidence and institutional experience arrive at a position in which so many of its institutions have so few good choices left?',
} as const;

export const report = {
  title: 'The 2026 Reckoning',
  subtitle:
    'Financial sustainability, solvency risk, and policy options for UK higher education',
  year: 2026,
  released: 'March 2026',
  version: '1.0',
  pages: 395,
  isbn: '978-1-0676223-0-5',
  doi: '10.5281/zenodo.18876752',
  doiUrl: 'https://doi.org/10.5281/zenodo.18876752',
  licence: 'CC BY 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  downloads: '8,000',
  citation:
    "O'Brien, J.M.D. (2026). The 2026 Reckoning: Financial sustainability, solvency risk, and policy options for UK higher education. https://doi.org/10.5281/zenodo.18876752",
  blurb:
    'An independent analysis of the published accounts of 150 UK universities, with ten-year projections for income, costs and solvency. Released free of charge.',
} as const;
