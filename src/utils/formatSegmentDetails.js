import { formatEdiDate } from "./formatEdiDate";
import { formatEdiTime } from "./formatEdiTime";

/**
 * Formats EDI date to MM/DD/YY format
 */
const formatDateMMDDYY = (dateStr) => {
  if (!dateStr) return "";
  
  let year, month, day;
  
  // Handle both 6-digit (YYMMDD) and 8-digit (YYYYMMDD) formats
  if (dateStr.length === 6) {
    year = dateStr.slice(0, 2);
    month = dateStr.slice(2, 4);
    day = dateStr.slice(4, 6);
    return `${month}/${day}/${year}`;
  } else if (dateStr.length === 8) {
    year = dateStr.slice(2, 4); // Last 2 digits of YYYY
    month = dateStr.slice(4, 6);
    day = dateStr.slice(6, 8);
    return `${month}/${day}/${year}`;
  }
  
  return dateStr;
};

/**
 * Formats a segment in detailed human-readable format
 * Returns an object with formattedText and rawText
 */
export const formatSegmentDetails = (segment, elementSeparator = "*", subElementSeparator = ">") => {
  if (!segment || !segment.parsed) {
    return {
      formattedText: "",
      rawText: segment?.raw || "",
    };
  }

  const { type, parsed } = segment;
  let formattedText = "";
  let rawText = segment.raw || "";

  switch (type) {
    case "ISA": {
      const isa = parsed.interchangeControlHeader;
      if (isa) {
        const elements = segment.elements || [];
        const rawDate = elements[9] || "";
        const rawTime = elements[10] || "";
        formattedText = `Interchange Control Header ` +
          `Authorization Information Qualifier ${isa.authorizationInfoQualifier || ""} ` +
          `Authorization Information ${isa.authorizationInfo || ""} ` +
          `Security Information Qualifier ${isa.securityInfoQualifier || ""} ` +
          `Security Information ${isa.securityInfo || ""} ` +
          `Interchange Id Qualifier ${isa.interchangeIdQualifier || ""} ` +
          `Interchange Sender Id ${isa.interchangeSenderId || ""} ` +
          `Interchange Id Qualifier 2 ${isa.interchangeIdQualifier2 || ""} ` +
          `Interchange Receiver Id ${isa.interchangeReceiverId || ""} ` +
          `Interchange Date ${formatDateMMDDYY(rawDate)} ` +
          `Interchange Time ${formatEdiTime(rawTime)} ` +
          `Repetition Separator ${isa.interchangeControlStandardsId || ""} ` +
          `Interchange Control Version Number ${isa.interchangeControlVersionNumber || ""} ` +
          `Interchange Control Number ${formatNumber(isa.interchangeControlNumber) || ""} ` +
          `Acknowledgement Requested ${isa.acknowledgmentRequested || ""} ` +
          `Usage Indicator ${isa.usageIndicator || ""} ` +
          `Component Element Separator ${isa.componentElementSeparator || ""} `;
      }
      break;
    }

    case "GS": {
      const gs = parsed.functionalGroupHeader;
      if (gs) {
        const elements = segment.elements || [];
        const rawDate = elements[4] || "";
        const rawTime = elements[5] || "";
        formattedText = `Functional Group Header ` +
          `Functional Identifier Code ${gs.functionalIdentifierCode || ""} ` +
          `Application Sender Code ${gs.applicationSenderCode || ""} ` +
          `Application Receiver Code ${gs.applicationReceiverCode || ""} ` +
          `Date ${formatDateMMDDYY(rawDate)} ` +
          `Time ${formatEdiTime(rawTime)} ` +
          `Group Control Number ${formatNumber(gs.groupControlNumber) || ""} ` +
          `Responsible Agency Code ${gs.responsibleAgencyCode || ""} ` +
          `Version Release Id ${gs.versionReleaseId || ""} `;
      }
      break;
    }

    case "ST": {
      const st = parsed.transactionSetHeader;
      if (st) {
        formattedText = `Transaction Set Header ` +
          `Transaction Set Identifier Code ${st.transactionSetIdentifierCode || ""} ` +
          `Transaction Set Control Number ${formatNumber(st.transactionSetControlNumber) || ""} `;
      }
      break;
    }

    case "IEA": {
      const iea = parsed.interchangeControlTrailer;
      if (iea) {
        formattedText = `Interchange Control Trailer ` +
          `Number Of Included Functional Groups ${formatNumber(iea.numberOfIncludedFunctionalGroups) || ""} ` +
          `Interchange Control Number ${formatNumber(iea.interchangeControlNumber) || ""} `;
      }
      break;
    }

    case "GE": {
      const ge = parsed.functionalGroupTrailer;
      if (ge) {
        formattedText = `Functional Group Trailer ` +
          `Number Of Included Transaction Sets ${formatNumber(ge.numberOfIncludedTransactionSets) || ""} ` +
          `Group Control Number ${formatNumber(ge.groupControlNumber) || ""} `;
      }
      break;
    }

    case "SE": {
      const se = parsed.transactionSetTrailer;
      if (se) {
        formattedText = `Transaction Set Trailer ` +
          `Number Of Included Segments ${formatNumber(se.numberOfIncludedSegments) || ""} ` +
          `Transaction Set Control Number ${formatNumber(se.transactionSetControlNumber) || ""} `;
      }
      break;
    }

    case "BHT": {
      const bht = parsed.beginningOfHierarchicalTransaction;
      if (bht) {
        formattedText = `Beginning Of Hierarchical Transaction ` +
          `Hierarchical Structure Code ${bht.hierarchicalStructureCode || ""} ` +
          `Transaction Set Purpose Code ${bht.transactionSetPurposeCode || ""} ` +
          `Reference Identification ${bht.referenceIdentification || ""} ` +
          `Transaction Set Creation Date ${bht.transactionSetCreationDate || ""} ` +
          `Transaction Set Creation Time ${bht.transactionSetCreationTime || ""} ` +
          `Claim Or Encounter Identifier ${bht.claimOrEncounterIdentifier || ""} `;
      }
      break;
    }

    case "NM1": {
      const nm1 = parsed.entityName;
      if (nm1) {
        formattedText = `Entity Name ` +
          `Entity Identifier Code ${nm1.entityIdentifierCode || ""} ` +
          `Entity Type Qualifier ${nm1.entityTypeQualifier || ""} ` +
          `Name Last Or Organization Name ${nm1.nameLastOrOrganizationName || ""} ` +
          `Name First ${nm1.nameFirst || ""} ` +
          `Name Middle ${nm1.nameMiddle || ""} ` +
          `Name Prefix ${nm1.namePrefix || ""} ` +
          `Name Suffix ${nm1.nameSuffix || ""} ` +
          `Identification Code Qualifier ${nm1.identificationCodeQualifier || ""} ` +
          `Identification Code ${nm1.identificationCode || ""} `;
      }
      break;
    }

    case "N3": {
      const n3 = parsed.addressInformation;
      if (n3) {
        formattedText = `Address Information ` +
          `Address Information ${n3.addressInformation || ""} ` +
          `Address Information 2 ${n3.addressInformation2 || ""} `;
      }
      break;
    }

    case "N4": {
      const n4 = parsed.geographicLocation;
      if (n4) {
        formattedText = `Geographic Location ` +
          `City Name ${n4.cityName || ""} ` +
          `State Or Province Code ${n4.stateOrProvinceCode || ""} ` +
          `Postal Code ${n4.postalCode || ""} ` +
          `Country Code ${n4.countryCode || ""} `;
      }
      break;
    }

    case "DMG": {
      const dmg = parsed.demographicInformation;
      if (dmg) {
        formattedText = `Demographic Information ` +
          `Date Time Period Format Qualifier ${dmg.dateTimePeriodFormatQualifier || ""} ` +
          `Date Time Period ${dmg.dateTimePeriod || ""} ` +
          `Gender Code ${dmg.genderCode || ""} ` +
          `Marital Status Code ${dmg.maritalStatusCode || ""} `;
      }
      break;
    }

    case "CLM": {
      const clm = parsed.claimInformation;
      if (clm) {
        formattedText = `Claim Information ` +
          `Claim Submitter Identifier ${clm.claimSubmitterIdentifier || ""} ` +
          `Monetary Amount ${clm.monetaryAmount || ""} ` +
          `Claim Filing Indicator Code ${clm.claimFilingIndicatorCode || ""} ` +
          `Non Institutional Claim Type Code ${clm.nonInstitutionalClaimTypeCode || ""} ` +
          `Health Care Service Location Information ${clm.healthCareServiceLocationInformation || ""} ` +
          `Related Cause Information ${clm.relatedCauseInformation || ""} ` +
          `Special Program Indicator ${clm.specialProgramIndicator || ""} ` +
          `Claim Frequency Type Code ${clm.claimFrequencyTypeCode || ""} `;
      }
      break;
    }

    case "HI": {
      const hi = parsed.healthCareDiagnosisCode;
      if (hi && hi.healthCareCodeInformation) {
        formattedText = `Health Care Diagnosis Code `;
        hi.healthCareCodeInformation.forEach((code, idx) => {
          formattedText += `Code List Qualifier Code ${code.codeListQualifierCode || ""} ` +
            `Industry Code ${code.industryCode || ""} `;
        });
      }
      break;
    }

    case "LX": {
      const lx = parsed.assignedNumber;
      if (lx) {
        formattedText = `Assigned Number ` +
          `Assigned Number ${lx.assignedNumber || ""} `;
      }
      break;
    }

    case "SV1": {
      const sv1 = parsed.professionalService;
      if (sv1) {
        formattedText = `Professional Service ` +
          `Product Service Id Qualifier ${sv1.compositeMedicalProcedureIdentifier?.productServiceIdQualifier || ""} ` +
          `Product Service Id ${sv1.compositeMedicalProcedureIdentifier?.productServiceId || ""} ` +
          `Line Item Charge Amount ${sv1.lineItemChargeAmount || ""} ` +
          `Unit Or Basis For Measurement Code ${sv1.unitOrBasisForMeasurementCode || ""} ` +
          `Service Unit Count ${sv1.serviceUnitCount || ""} ` +
          `Place Of Service Code ${sv1.placeOfServiceCode || ""} ` +
          `Composite Diagnosis Code Pointer ${sv1.compositeDiagnosisCodePointer || ""} `;
      }
      break;
    }

    case "DTP": {
      const dtp = parsed.dateTimePeriod;
      if (dtp) {
        formattedText = `Date Time Period ` +
          `Date Time Qualifier ${dtp.dateTimeQualifier || ""} ` +
          `Date Time Period Format Qualifier ${dtp.dateTimePeriodFormatQualifier || ""} ` +
          `Date Time Period ${dtp.dateTimePeriod || ""} `;
      }
      break;
    }

    case "REF": {
      const ref = parsed.referenceInformation;
      if (ref) {
        formattedText = `Reference Information ` +
          `Reference Identification Qualifier ${ref.referenceIdentificationQualifier || ""} ` +
          `Reference Identification ${ref.referenceIdentification || ""} ` +
          `Description ${ref.description || ""} `;
      }
      break;
    }

    default: {
      // Generic formatting for unknown segments
      if (parsed.elements && Array.isArray(parsed.elements)) {
        formattedText = `${parsed.description || type} `;
        parsed.elements.forEach((elem) => {
          formattedText += `Element ${elem.position} ${elem.value || ""} `;
        });
      } else {
        formattedText = `${parsed.description || type} `;
        // Try to format from raw elements
        if (segment.elements && segment.elements.length > 1) {
          segment.elements.slice(1).forEach((elem, idx) => {
            formattedText += `Element ${idx + 1} ${elem || ""} `;
          });
        }
      }
      break;
    }
  }

  return {
    formattedText: formattedText.trim(),
    rawText: rawText,
  };
};

/**
 * Formats a number with comma separators for thousands
 */
const formatNumber = (numStr) => {
  if (!numStr) return "";
  const num = parseInt(numStr, 10);
  if (isNaN(num)) return numStr;
  return num.toLocaleString();
};

