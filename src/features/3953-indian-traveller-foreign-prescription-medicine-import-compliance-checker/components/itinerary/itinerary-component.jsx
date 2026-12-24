// Itinerary Component
// Displays and handles itinerary export functionality.
import React from 'react'
import { exportItinerary } from '../../../../utils/route-engine'

/**
 * ItineraryComponent - Displays itinerary and export options
 * Props: itineraryData - itinerary data from exportItinerary(), onExport - callback on export
 */
export function ItineraryComponent({ itineraryData, onExport }) {
  const handleExport = (format) => {
    if (onExport) {
      onExport(format)
    }
    exportItinerary({
      ruleMatchingResult: itineraryData.ruleMatchingResult,
      format,
    })
  }

  return (
    <div
      className="itinerary"
      aria-label="Travel itinerary and export"
    >
      <h2>Travel Itinerary</h2>

      <div className="itinerary-details">
        <h3>Journey Details</h3>
        <p>
          <strong>Origin:</strong> {itineraryData.journey.origin?.name || 'Not specified'}
        </p>
        <p>
          <strong>Destination:</strong> {itineraryData.journey.destination?.name || 'Not specified'}
        </p>
        {itineraryData.journey.transitCountries &&
        itineraryData.journey.transitCountries.length > 0 && (
          <p>
            <strong>Transit Countries:</strong>{' '}
            {itineraryData.journey.transitCountries
              .map((t) => t.name)
              .join(', ')}
        </p>
        )}
        <p>
          <strong>Travel Mode:</strong> {itineraryData.journey.travelMode || 'Not specified'}
        </p>
        <p>
          <strong>Carrier:</strong> {itineraryData.journey.carrier || 'Not specified'}
        </p>
      </div>

      <div className="traveller-need">
        <h3>Medicine Details</h3>
        <p>
          <strong>Brand Name:</strong>{' '}
          {itineraryData.travellerNeed.brandName || 'Not specified'}
        </p>
        <p>
          <strong>Generic Name:</strong>{' '}
          {itineraryData.travellerNeed.genericName || 'Not specified'}
        </p>
        <p>
          <strong>Classification:</strong>{' '}
          {itineraryData.travellerNeed.classification || 'Not specified'}
        </p>
        <p>
          <strong>Quantity:</strong>{' '}
          {itineraryData.travellerNeed.carriedQuantity || 'Not specified'}
          {itineraryData.travellerNeed.quantityUnit || ''}
        </p>
        <p>
          <strong>Original Packaging:</strong>{' '}
          {itineraryData.travellerNeed.inOriginalPackaging ? 'Yes' : 'No'}
        </p>
        <p>
          <strong>Doctor Letter:</strong>{' '}
          {itineraryData.travellerNeed.hasDoctorLetter ? 'Yes' : 'No'}
        </p>
      </div>

      <div className="compliance-summary">
        <h3>Compliance Summary</h3>
        <p>
          <strong>Overall Status:</strong> {itineraryData.complianceSummary.overallStatus}
        </p>
        <p>
          <strong>Applicable Rules:</strong> {itineraryData.complianceSummary.totalApplicable}
        </p>
        <p>
          <strong>Satisfied:</strong> {itineraryData.complianceSummary.totalSatisfied}
        </p>
        <p>
          <strong>Flagged:</strong> {itineraryData.complianceSummary.totalFlagged}
        </p>
        <p>
          <strong>Conflicting:</strong> {itineraryData.complianceSummary.totalConflicting}
        </p>
      </div>

      <div className="export-options">
        <h3>Export Itinerary</h3>
        <p>Choose export format:</p>

        <button
          className="export-btn"
          onClick={() => handleExport('text')}
          aria-label="Export as text"
        >
          Text Format
        </button>

        <button
          className="export-btn"
          onClick={() => handleExport('csv')}
          aria-label="Export as CSV"
        >
          CSV Format
        </button>

        <button
          className="export-btn"
          onClick={() => handleExport('pdf')}
          aria-label="Export as PDF"
        >
          PDF Format
        </button>
      </div>

      <p className="export-disclaimer">
        {itinerary.disclaimer || 'This itinerary is for personal planning guidance only. It does not constitute a legal customs declaration.'}
      </p>
    </div>
  )
}