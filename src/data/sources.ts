/**
 * Sources behind the proposal, numbered as in the concept brief so that
 * citations in the interface and in the brief point at the same entries.
 */
export interface Source {
  number: number;
  title: string;
  note: string;
}

export const SOURCES: readonly Source[] = [
  {
    number: 1,
    title: 'Tatweer Hackathon, Edition 2',
    note: 'The environment challenge, official dates and two-person test.',
  },
  {
    number: 2,
    title: 'Al-Muaini et al. (2019), Agricultural Water Management',
    note: 'Commercial date farms in Abu Dhabi, canopy light interception and the 1.5 irrigation allowance.',
  },
  {
    number: 3,
    title: 'Al-Muaini et al. (2019), Chronica Horticulturae 59(4), p. 33',
    note: 'Published relationship between fractional ground cover and the crop coefficient.',
  },
  {
    number: 4,
    title: 'Copernicus Sentinel-2 Products Specification, issue 15.1',
    note: 'Spatial resolution of visible and near-infrared bands.',
  },
  {
    number: 5,
    title: 'FAO, Date Palm Cultivation, chapter VII',
    note: 'Irrigation scheduling and the distinction between well-water and soil salinity.',
  },
];
