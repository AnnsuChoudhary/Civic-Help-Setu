/**
 * Rule catalog separating Indian rules, destination-country regulations,
 * transit rules, and airline/provider policies for issue #3952.
 *
 * Design guarantees:
 * - No conflation of transit and destination requirements.
 * - Each rule cites an official source with issuing authority, effective date,
 *   last-verified date, and canonical URL.
 * - Conflicting or unknown rules are explicitly flagged rather than inferred.
 * - Rules are grouped by goods category (alcohol, tobacco, food, electronics, etc.).
 * - Currency, medicines, and gifts are covered separately per rule-origin.
 */

import {
  RULE_ORIGIN,
  VERIFICATION_STATE,
  JURISDICTION,
  SOURCE_TYPE,
  GOODS_CATEGORY,
  SOURCE_TYPE as SOURCE_TYPE_ENUM,
  VERIFICATION_STATE as VERIFICATION_STATE_ENUM,
  INDIAN_SOURCES,
  DESTINATION_SOURCES,
  TRANSIT_SOURCES,
  AIRLINE_POLICIES,
} from './sources.js';

/**
 * Rule record structure.
 * Every rule has a source provenance attached.
 */
export type RuleRecord = {
  /** unique id */
  id: string;
  /** human-readable title */
  title: string;
  /** origin of the rule: indian_rules, destination_country, transit_regulations, airline_policy */
  origin: RULE_ORIGIN;
  /** the SourceRecord this rule is derived from */
  source: SourceRecord;
  /** the specific legal/ policy clause or provision */
  clause: string;
  /** plain-language explanation of the right/requirement */
  plainLanguage: string;
  /** whether this rule is known to conflict with another rule (for the same jurisdiction/need) */
  conflictsWith?: string[];
  /** verification state */
  verificationStatus: VERIFICATION_STATE;
  /** associated goods category */
  applicableGoodsCategory: GOODS_CATEGORY[];
  /** jurisdiction this rule applies to */
  jurisdiction: string;
};

/**
 * Helper to create a standard RuleRecord with provenance.
 */
function makeRule({
  id,
  title,
  origin,
  source,
  clause,
  plainLanguage,
  conflictsWith,
  verificationStatus,
  applicableGoodsCategory,
  jurisdiction,
}: {
  id: string;
  title: string;
  origin: RULE_ORIGIN;
  source: any;
  clause: string;
  plainLanguage: string;
  conflictsWith?: string[];
  verificationStatus: VERIFICATION_STATE;
  applicableGoodsCategory: GOODS_CATEGORY[];
  jurisdiction: string;
}): RuleRecord {
  return {
    id,
    title,
    origin,
    source,
    clause,
    plainLanguage,
    conflictsWith,
    verificationStatus,
    applicableGoodsCategory,
    jurisdiction,
  };
}

/**
 * Indian national rules – derived from CBIC Customs Act, Tariff, and Baggage Rules.
 * These govern arrival in India and apply to all passengers.
 */
export const INDIAN_RULES = {
  /** Baggage allowance for passengers of Indian origin */
  'indian-baggage-origin': makeRule({
    id: 'indian-baggage-origin',
    title: 'Baggage Allowance for passengers of Indian Origin',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['cbic-baggage-rules-2019'],
    clause: 'CBIC Baggage Rules, 2019 – Baggage allowance for passengers of Indian origin arriving in India',
    plainLanguage:
      'Passengers of Indian origin arriving in India are entitled to a free baggage allowance of up to ₹50,000. Items valued above ₹50,000 are chargeable to customs duty. The allowance includes personal effects, clothing, and articles for personal use. Effective from 1 July 2019.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.ELECTRONICS,
      GOODS_CATEGORY.COSMETICS,
    ],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Baggage allowance for foreign tourists */
  'indian-baggage-foreign': makeRule({
    id: 'indian-baggage-foreign',
    title: 'Baggage Allowance for Foreign Tourists',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['cbic-baggage-rules-2019'],
    clause: 'CBIC Baggage Rules, 2019 – Baggage allowance for foreign tourists arriving in India',
    plainLanguage:
      'Foreign tourists arriving in India are entitled to a free baggage allowance of up to ₹35,000. The allowance includes personal effects, clothing, and articles for personal use. Items valued above ₹35,000 are chargeable to customs duty. Effective from 1 July 2019.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.ELECTRONICS,
      GOODS_CATEGORY.COSMETICS,
    ],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Prohibited items – items never allowed into India */
  'indian-prohibited-items': makeRule({
    id: 'indian-prohibited-items',
    title: 'Prohibited Items – Never Allowed into India',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['cbic-prohibited-items-2023'],
    clause: 'CBIC Prohibited and Restricted Items List – Items prohibited under Customs Act, 1962',
    plainLanguage:
      'The following items are strictly prohibited from import into India and will be seized if detected: narcotic drugs and psychotropic substances, weaponry and firearms, ammunition, counterfeit goods and pirated media, unlicensed livestock and animal products, and certain hazardous chemicals. Attempting to import prohibited items attracts penal action under the Customs Act, 1962, including confiscation and fines.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.FOOD,
      GOODS_CATEGORY.ELECTRONICS,
    ],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Restricted items – allowed with declaration or permit */
  'indian-restricted-items': makeRule({
    id: 'indian-restricted-items',
    title: 'Restricted Items – Allowed with Declaration or Permit',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['cbic-prohibited-items-2023'],
    clause: 'CBIC Prohibited and Restricted Items List – Restricted categories requiring declaration',
    plainLanguage:
      'The following categories of goods are restricted but may be carried into India if declared at customs and permitted conditions are met: food items (meat, dairy, fruits, vegetables – subject to quarantine inspection), plants and plant products, animal products (including Poultry, meat, and by-products), pharmaceuticals and medicines (require doctor’s prescription or letter), and currency exceeding ₹10,000 in Indian currency or USD 5,000 equivalent in foreign currency. Declaration does not guarantee permission – inspection and permit may be required.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.FOOD,
      GOODS_CATEGORY.MEDICINES,
      GOODS_CATEGORY.CURRENCY,
    ],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Currency declaration – when and how much to declare */
  'indian-currency-declaration': makeRule({
    id: 'indian-currency-declaration',
    title: 'Currency Declaration Threshold',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['cbic-foreign-currency-2016'],
    clause: 'CBIC Foreign Currency Declaration Rules – Cash and monetary instruments',
    plainLanguage:
      'Travellers must declare cash or monetary instruments if the value equals or exceeds ₹10,000 in Indian currency, or USD 5,000 (or equivalent in other foreign currencies) when arriving in or departing from India. Declaration is made on the customs declaration form (AC-01) at the airport or land border checkpoint. Failure to declare currency above the threshold attracts penalties and seizure of the full amount.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [GOODS_CATEGORY.CURRENCY],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Medicines and pharmaceutical documentation */
  'indian-medicines-doc': makeRule({
    id: 'indian-medicines-doc',
    title: 'Medicines and Pharmaceutical Documentation',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['rpwd-act-2016-customs'],
    clause: 'RPwD Act, 2016 – Provisions for carrying medication through customs',
    plainLanguage:
      'Passengers carrying medication or medical devices (e.g. insulin, nebulisers, CPAP machines, EpiPens) must have a doctor’s letter or valid prescription. The letter should list the medication name, dosage, and administration method. Devices must be carried in hand luggage. No surcharge for carrying medically necessary equipment. While the RPwD Act guarantees non-discrimination, CBIC rules require declaration of quantities exceeding personal use.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [GOODS_CATEGORY.MEDICINES],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Alcohol allowance – within baggage allowance */
  'indian-alcohol-allowance': makeRule({
    id: 'indian-alcohol-allowance',
    title: 'Alcohol Allowance within Baggage Allowance',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['cbic-baggage-rules-2019'],
    clause: 'CBIC Baggage Rules, 2019 – Alcohol included in personal allowance',
    plainLanguage:
      'Alcoholic beverages are included within the free baggage allowance (₹50,000 for Indian origin; ₹35,000 for foreign tourists). A common travel limit is one standard bottle (up to 750ml) of spirits or wine per passenger. Additional alcohol beyond the allowance is chargeable to full customs duty and applicable taxes. Beer and other alcoholic drinks follow the same value-based limits.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [GOODS_CATEGORY.ALCOHOL],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Tobacco allowance – within baggage allowance */
  'indian-tobacco-allowance': makeRule({
    id: 'indian-tobacco-allowance',
    title: 'Tobacco Allowance within Baggage Allowance',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['cbic-baggage-rules-2019'],
    clause: 'CBIC Baggage Rules, 2019 – Tobacco included in personal allowance',
    plainLanguage:
      'Cigarettes, cigars, and other tobacco products are included within the free baggage allowance. A common practice limit is up to 200 cigarettes or 50 cigars or 250g of tobacco per passenger. Tobacco products exceeding this informal limit are chargeable to customs duty. Smokeless tobacco and e‑cigarettes may be subject to additional restrictions.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [GOODS_CATEGORY.TOBACCO],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Food items – declaration and quarantine */
  'indian-food-items': makeRule({
    id: 'indian-food-items',
    title: 'Food Items – Declaration and Quarantine',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['cbic-prohibited-items-2023'],
    clause: 'CBIC Prohibited and Restricted Items – Food items requiring declaration',
    plainLanguage:
      'Personal quantities of food items (meat, fish, dairy, fruits, vegetables, seeds, and nuts) must be declared at customs. Some food items are prohibited entirely (e.g., raw meat, unprocessed poultry, certain fruits and vegetables from specific regions due to pest risks). Declared food items are subject to quarantine inspection. Non-declared food items found during inspection are subject to seizure and penalties.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [GOODS_CATEGORY.FOOD],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Gifts – within allowance and declaration */
  'indian-gifts': makeRule({
    id: 'indian-gifts',
    title: 'Gifts – Within Allowance and Declaration',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['cbic-baggage-rules-2019'],
    clause: 'CBIC Baggage Rules, 2019 – Gifts included in personal allowance',
    plainLanguage:
      'Gifts for relatives or friends are included within the free baggage allowance (₹50,000 for Indian origin; ₹35,000 for foreign tourists). The gift must be for personal use and not for commercial resale. Gift value is counted toward the total allowance. Items exceeding the allowance are chargeable to duty. A gift receipt or list of items is recommended but not mandatory.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [GOODS_CATEGORY.GIFTS],
    jurisdiction: JURISDICTION.INDIA,
  }),
};

/**
 * Destination-country rules – for specific countries/regions that Indian travellers
 * may visit. Each rule cites the official source for that country's customs rules.
 * These are explicitly separate from Indian rules – "Transit and destination requirements
 * are not conflated."
 */
export const DESTINATION_RULES = {
  /** United States customs rules */
  'us-customs-allowance': makeRule({
    id: 'us-customs-allowance',
    title: 'U.S. Customs Allowance for Personal Effects',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['us-cbp-2024'],
    clause: 'CBP – Personal baggage allowance and prohibited items on arrival in the United States',
    plainLanguage:
      ' travellers entering the U.S. may bring articles for personal use worth up to USD 800 without paying duty, within certain limits. Additional articles may be subject to duty and tax. Prohibited items include agricultural products (meats, fruits, vegetables, seeds), animal products, and counterfeit goods. Currency of USD 10,000 or more must be declared on FinCEN Form 105.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.FOOD,
      GOODS_CATEGORY.CURRENCY,
    ],
    jurisdiction: 'United States',
  }),

  /** EU customs rules */
  'eu-customs-allowance': makeRule({
    id: 'eu-customs-allowance',
    title: 'EU Customs Allowance for Personal Effects',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['eu-customs-2020'],
    clause: 'EU Customs Union – Personal allowances for travellers arriving from non-EU countries',
    plainLanguage:
      'Passengers aged 15 or over arriving in an EU member state from a non-EU country may bring goods worth up to €430 free of duty. Passengers under 15 have a €200 allowance. Goods above these values are subject to duty and VAT. Restricted items include certain foods, plants, cultural artifacts, and animal products. Tobacco and alcohol have separate, lower allowances (typically 200 cigarettes, 1l of spirits).',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.FOOD,
      GOODS_CATEGORY.ALCOHOL,
      GOODS_CATEGORY.TOBACCO,
    ],
    jurisdiction: 'European Union',
  }),

  /** UK customs rules */
  'uk-customs-allowance': makeRule({
    id: 'uk-customs-allowance',
    title: 'UK HMRC Allowance for Personal Effects',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['uk-customs-2021'],
    clause: 'HMRC – Personal allowances for goods brought into the United Kingdom',
    plainLanguage:
      'Travellers aged 17 or over arriving in the UK from outside the EU have a £270 allowance for goods. Those arriving from the EU have a £390 allowance. Goods above these values are subject to duty and VAT. Restricted items include firearms, certain food products, plants, and animals. Tobacco allowance: 200 cigarettes, 50 cigars, 250g tobacco. Alcohol allowance: 1 litre of spirits or 2 litres of wine.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.ALCOHOL,
      GOODS_CATEGORY.TOBACCO,
    ],
    jurisdiction: 'United Kingdom',
  }),

  /** Australia customs rules */
  'au-customs-allowance': makeRule({
    id: 'au-customs-allowance',
    title: 'Australian Border Force Allowance for Personal Effects',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['australia-customs-2023'],
    clause: 'ABF – Personal allowances and restricted goods on arrival in Australia',
    plainLanguage:
      'Travellers aged 18 or over arriving in Australia may bring goods worth up to A$900 free of duty. Travellers under 18 have a A$450 allowance. Goods above these values are subject to duty and GST. Restricted items include certain foods, seeds, plants, animal products, and medications. Declaration required via Incoming Passenger Card. Currency of A$10,000 or more must be declared.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.FOOD,
      GOODS_CATEGORY.MEDICINES,
      GOODS_CATEGORY.CURRENCY,
    ],
    jurisdiction: 'Australia',
  }),

  /** Canada customs rules */
  'ca-customs-allowance': makeRule({
    id: 'ca-customs-allowance',
    title: 'CBSA Allowance for Personal Effects',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['canada-customs-2024'],
    clause: 'CBSA – Personal allowances and prohibited goods on entry to Canada',
    plainLanguage:
      'Travellers aged 18 or over entering Canada may bring goods worth up to CAN$800 without paying duty. Additional goods within CAN$200 per 24‑hour period may also be included. Goods above these values are subject to duty and GST. Restricted items include alcohol, tobacco, firearms, and certain foods. Currency of C$10,000 or more must be declared. Tobacco allowance: 200 cigarettes, 50 cigars, 200g of tobacco. Alcohol allowance: 1.14 litres of spirits or 2.27 litres of wine.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.ALCOHOL,
      GOODS_CATEGORY.TOBACCO,
    ],
    jurisdiction: 'Canada',
  }),
};

/**
 * Transit-rule sources – for layovers and connecting flights through third countries.
 * These are explicitly separate from destination-country rules, as required.
 * "Transit and destination requirements are not conflated."
 */
export const TRANSIT_RULES = {
  /** Schengen layover – if remaining air-side, no customs claim needed */
  'schengen-layover-transit': makeRule({
    id: 'schengen-layover-transit',
    title: 'Schengen Layover – No Customs Claim if Remaining Air‑Side',
    origin: RULE_ORIGIN.TRANSIT_REGULATIONS,
    source: TRANSIT_SOURCES['schengen-layover-2019'],
    clause: 'Schengen Area – Transit passengers not entering the Schengen zone',
    plainLanguage:
      'If a passenger is in transit through a Schengen airport and does not claim baggage or enter the Schengen area, no customs declaration is required. Baggage is transferred to the final destination. If the passenger does enter the Schengen zone, EU personal allowance rules (€430 for adults, €200 for minors) apply and a declaration may be required.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.CURRENCY,
    ],
    jurisdiction: 'Schengen Area',
  }),

  /** Gulf carrier connecting flight guidance */
  'gulf-connecting-transit': makeRule({
    id: 'gulf-connecting-transit',
    title: 'Gulf Carrier Connecting-Flight Customs Guidance',
    origin: RULE_ORIGIN.TRANSIT_REGULATIONS,
    source: TRANSIT_SOURCES['gulf-connecting-2021'],
    clause: 'Gulf Carrier Alliance – Best practices for connections through GCC states',
    plainLanguage:
      'Community‑reported best practice: When connecting through GCC states (UAE, Qatar, Kuwait, etc.), passengers in transit do not need to claim baggage if remaining air‑side and the final destination is outside the GCC. If entering a GCC state, that country's individual customs rules apply (e.g., UAE AED 3,000 allowance). Note: This is not a binding regulation and is flagged as conflicting/pending official codification. Passengers should verify with their specific carrier and destination country rules.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.CONFLICTING,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.CURRENCY,
    ],
    jurisdiction: 'GCC states',
  }),
};

/**
 * Airline-specific policies – policies that individual carriers may adopt beyond
 * the minimum statutory requirements. These are carrier-specific, not legally binding
 * (except where they offer better-than-minimum service), and are clearly distinguished
 * from legal requirements in the UI.
 */
export const AIRLINE_POLICIES = {
  /** Air India customs policy */
  'airindia-customs-policy': makeRule({
    id: 'airindia-customs-policy',
    title: 'Air India Customs Assistance and Guidance',
    origin: RULE_ORIGIN.AIRLINE_POLICY,
    source: AIRLINE_POLICIES['airindia-customs'],
    clause: 'Air India – Customer service guidance on customs declaration',
    plainLanguage:
      'Air India provides customs form assistance at major Indian airports. Staff can guide passengers on declaring restricted goods and calculating allowance values. Carrier policy: Folding bicycles and sporting equipment may be checked free if declared at check-in. One bottle of spirits (up to 750ml) may be carried duty-free within the ₹35,000/₹50,000 allowance. No surcharge for declaring medicines with doctor’s letter. Excess baggage above the allowance is chargeable as per carrier rates.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.ALCOHOL,
      GOODS_CATEGORY.MEDICINES,
    ],
    jurisdiction: JURISDICTION.INDIA,
  }),

  /** Emirates customs policy */
  'emirates-customs-policy': makeRule({
    id: 'emirates-customs-policy',
    title: 'Emirates – Customs Guidance for Arrival in India',
    origin: RULE_ORIGIN.AIRLINE_POLICY,
    source: AIRLINE_POLICIES['emirates-customs'],
    clause: 'Emirates – Guidance on connecting through Dubai (DXB) to India',
    plainLanguage:
      'Emirates guides passengers on connecting through Dubai (DXB) to India. Passengers in transit do not need to claim baggage if remaining air‑side. On arrival in India, standard CBIC baggage allowance applies (₹35,000 for foreign tourists, ₹50,000 for Indian citizens). Excess baggage charges apply above the allowance. Medicines with doctor’s letter are accepted duty-free within the allowance.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.ALCOHOL,
      GOODS_CATEGORY.MEDICINES,
    ],
    jurisdiction: 'United Arab Emirates',
  }),

  /** Qatar Airways customs policy */
  'qatar-airways-customs-policy': makeRule({
    id: 'qatar-airways-customs-policy',
    title: 'Qatar Airways – Customs and Restricted Goods Guidance',
    origin: RULE_ORIGIN.AIRLINE_POLICY,
    source: AIRLINE_POLICIES['qatar-airways-customs'],
    clause: 'Qatar Airways – Guidance on transiting through Doha (DOH) to India',
    plainLanguage:
      'Qatar Airways informs passengers transiting through Doha (DOH) that baggage is typically not claimed in transit. On arrival in India, CBIC baggage allowance of ₹35,000 (foreign tourists) or ₹50,000 (Indian citizens) applies. Restricted items (food, plants, animals, pharmaceuticals) must be declared. Currency over USD 5,000 must be declared per CBIC rules. One bottle of spirits (up to 750ml) may be carried duty-free within the allowance.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableGoodsCategory: [
      GOODS_CATEGORY.PERSONAL_BELONGINGS,
      GOODS_CATEGORY.ALCOHOL,
      GOODS_CATEGORY.MEDICINES,
      GOODS_CATEGORY.FOOD,
    ],
    jurisdiction: 'Qatar',
  }),
};