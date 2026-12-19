/**
 * Sources behind the proposal, numbered as in the concept brief so that
 * citations in the interface and in the brief point at the same entries.
 */
export interface Source {
  number: number;
  title: string;
  note: string;
  /** Where to read it, the same link as in the concept brief. */
  url: string;
}

export const SOURCES: readonly Source[] = [
  {
    number: 1,
    title: 'Tatweer Hackathon, Edition 2',
    note: 'The environment challenge, official dates and two-person test.',
    url: 'https://tatweerhackathon.com/hackathon',
  },
  {
    number: 2,
    title: 'Al-Muaini et al. (2019), Agricultural Water Management',
    note: 'Commercial date farms in Abu Dhabi, canopy light interception and the 1.5 irrigation allowance.',
    url: 'https://www.sciencedirect.com/science/article/pii/S0378377419305438',
  },
  {
    number: 3,
    title: 'Al-Muaini et al. (2019), Chronica Horticulturae 59(4), p. 33',
    note: 'Published relationship between fractional ground cover and the crop coefficient.',
    url: 'https://www.biosaline.org/sites/default/files/publicationsfile/ch5904.pdf#page=4',
  },
  {
    number: 4,
    title: 'Copernicus Sentinel-2 Products Specification, issue 15.1',
    note: 'Spatial resolution of visible and near-infrared bands.',
    url: 'https://sentinels.copernicus.eu/documents/d/sentinel/sentinel-2-products-specification-document-15_1',
  },
  {
    number: 5,
    title: 'FAO, Date Palm Cultivation, chapter VII',
    note: 'Irrigation scheduling and the distinction between well-water and soil salinity.',
    url: 'https://www.fao.org/4/Y4360E/y4360e0b.htm',
  },
];
