import { serviceDenialRationPensionRoom } from './service-denial-ration-pension-room';
import { recordsAccessRtiSanctionRoom } from './records-access-rti-sanction-room';
import { consumerDisputeGrievanceRoom } from './consumer-dispute-grievance-room';
import { localInfrastructureDrainPowerRoom } from './local-infrastructure-drain-power-room';

export const CIVIC_RIGHTS_ESCAPE_SCENARIOS = [
  serviceDenialRationPensionRoom,
  recordsAccessRtiSanctionRoom,
  consumerDisputeGrievanceRoom,
  localInfrastructureDrainPowerRoom,
];

export {
  serviceDenialRationPensionRoom,
  recordsAccessRtiSanctionRoom,
  consumerDisputeGrievanceRoom,
  localInfrastructureDrainPowerRoom,
};
