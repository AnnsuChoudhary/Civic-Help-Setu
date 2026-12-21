/**
 * Index file for overseas Indian community directory fixtures.
 * Re-exports all fixture modules for easy importing.
 */

export * from './countries'
export * from './cities'
export * from './authorities'
export * from './services'
export * from './verificationStatus'

export {
  LOCATION_ROUTING,
  monitorFreshness,
  makeService,
  makeOrganisation,
  makeSource,
  validateServiceData,
  validateOrganisationData,
  exportContactList,
  getLowBandwidthEntry,
  getPlainLanguageExplanation,
  getDirectorySummary,
  DEFAULT_SERVICES,
  DEFAULT_ORGANISATIONS,
  DEFAULT_AUTHORITIES,
}
