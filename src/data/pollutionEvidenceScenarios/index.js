import airPm25RoadsideCalibration from './air-pm25-roadside-calibration.js';
import waterTurbidityDrainSampling from './water-turbidity-drain-sampling.js';
import noiseCurfewAcousticMetadata from './noise-curfew-acoustic-metadata.js';

export const POLLUTION_EVIDENCE_SCENARIOS = [
  airPm25RoadsideCalibration,
  waterTurbidityDrainSampling,
  noiseCurfewAcousticMetadata,
];

export const OBSERVATION_DOMAINS = Object.freeze({
  air: {
    id: 'air',
    label: 'Air Quality',
    plainLabel: 'Air Dust & Smoke',
    unit: 'ug/m3',
  },
  water: {
    id: 'water',
    label: 'Water Quality',
    plainLabel: 'Water Cloudiness & pH',
    unit: 'NTU',
  },
  noise: {
    id: 'noise',
    label: 'Acoustic / Noise',
    plainLabel: 'Sound Levels',
    unit: 'dB(A)',
  },
});

export default POLLUTION_EVIDENCE_SCENARIOS;
