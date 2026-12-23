// Public institutions, never applicants. ITI samples belong to districts, not map points.
export const sourceDate = '2026-12-23';
export const trainingSource = 'https://dsde.uk.gov.in/iti-wise-trades/';
export const towns = [
  {
    name: 'Dehradun', lat: 30.345, lon: 78.029, district: 'Dehradun',
    centres: ['Dehradun Boys', 'Dehradun Women'],
    rail: 'District guidance places the station 1–2 km from the city centre.',
    transport: 'https://dehradun.nic.in/how-to-reach/'
  },
  {
    name: 'Haldwani', lat: 29.22, lon: 79.52, district: 'Nainital',
    centres: ['Haldwani Boys', 'Betalghat'],
    rail: 'District guidance lists Kathgodam rail connections. Local transfer distance unverified.',
    transport: 'https://nainital.nic.in/how-to-reach-nainital-by-rail/'
  },
  {
    name: 'Almora', lat: 29.5971, lon: 79.6591, district: 'Almora',
    centres: ['MASI-Almora'],
    rail: 'District guidance places Kathgodam station about 90 km away.',
    transport: 'https://almora.nic.in/faq/'
  },
  {
    name: 'Pithoragarh', lat: 29.58, lon: 80.22, district: 'Pithoragarh',
    centres: ['Jakhpuran'],
    rail: 'District guidance places Tanakpur station about 138 km away.',
    transport: 'https://pithoragarh.nic.in/how-to-reach/'
  }
];

export const notices = [
  {
    town: 'Dehradun', title: 'IRDE · 2025', remote: 'Physical attendance tied to payment. Confirm remote options.',
    url: 'https://drdo.gov.in/drdo/sites/default/files/vacancy/advtIRDE20062025.pdf'
  },
  {
    town: 'Haldwani', title: 'DIBER · 2025',
    url: 'https://www.drdo.gov.in/drdo/sites/default/files/career-vacancy-documents/advtDIPAS26062025.pdf'
  }
];
