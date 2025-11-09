/**
 * EDI Parser for Healthcare X12 files
 * Supports various EDI transaction types (837, 835, 834, 270/271, etc.)
 */
import { formatEdiDate } from "./formatEdiDate";
import { formatEdiTime } from "./formatEdiTime";

export class EDIParser {
  constructor(fileContent) {
    console.log("File content received in parser:", fileContent?.slice(0, 100));
    this.fileContent = fileContent;
    this.segments = [];
    this.parsedData = {
      interchange: {},
      functionalGroups: [],
      transactions: [],
      rawSegments: [],
    };
    this.elementSeparator = "*";
    this.segmentSeparator = "~";
    this.subElementSeparator = ">";

    // Detect separators from ISA segment
    this.detectSeparators();
  }

  detectSeparators() {
    // ISA segment is always the first and contains separator info
    const isaLine =
      this.fileContent.split("\n")[0] || this.fileContent.split("\r")[0] || "";
    if (isaLine.startsWith("ISA")) {
      // ISA segment format: ISA*[element separator]*[subelement separator]*[repetition separator]*[component separator]
      // The separators are typically at positions shown in the ISA segment
      this.elementSeparator = isaLine[3] || "*";
      // The segment terminator is typically after the last element
      this.segmentSeparator = isaLine[isaLine.length - 1] || "~";

      // Try to find segment separator from the file
      const segmentMatch = this.fileContent.match(/([^ISA*])$/m);
      if (segmentMatch) {
        this.segmentSeparator = segmentMatch[1].trim() || "~";
      }
    }
  }

  parse() {
    try {
      // Normalize line endings and split into segments
      const normalized = this.fileContent
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\n+/g, "\n");

      // Split by segment separator
      const rawSegments = normalized
        .split(this.segmentSeparator)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      this.segments = rawSegments.map((segment, index) => {
        const elements = segment.split(this.elementSeparator);
        const segmentId = elements[0];

        return {
          index: index + 1,
          raw: segment,
          id: segmentId,
          elements: elements,
          parsed: this.parseSegment(segmentId, elements),
        };
      });

      // Parse structure
      this.parseInterchange();
      this.parseFunctionalGroups();
      this.parseTransactions();

      return {
        success: true,
        data: this.parsedData,
        segments: this.segments,
        summary: this.generateSummary(),
        separators: {
          element: this.elementSeparator,
          segment: this.segmentSeparator,
          subElement: this.subElementSeparator,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null,
      };
    }
  }

  parseSegment(segmentId, elements) {
    const parsed = {
      type: segmentId,
      description: this.getSegmentDescription(segmentId),
    };

    switch (segmentId) {
      case "ISA":
        parsed.interchangeControlHeader = {
          authorizationInfoQualifier: elements[1],
          authorizationInfo: elements[2],
          securityInfoQualifier: elements[3],
          securityInfo: elements[4],
          interchangeIdQualifier: elements[5],
          interchangeSenderId: elements[6],
          interchangeIdQualifier2: elements[7],
          interchangeReceiverId: elements[8],
          interchangeDate: formatEdiDate(elements[9]),
          interchangeTime: formatEdiTime(elements[10]),
          interchangeControlStandardsId: elements[11],
          interchangeControlVersionNumber: elements[12],
          interchangeControlNumber: elements[13],
          acknowledgmentRequested: elements[14],
          usageIndicator: elements[15],
          componentElementSeparator: elements[16],
        };
        break;

      case "GS":
        parsed.functionalGroupHeader = {
          functionalIdentifierCode: elements[1],
          applicationSenderCode: elements[2],
          applicationReceiverCode: elements[3],
          date: formatEdiDate(elements[4]),
          time: formatEdiTime(elements[5]),
          groupControlNumber: elements[6],
          responsibleAgencyCode: elements[7],
          versionReleaseId: elements[8],
        };
        break;

      case "ST":
        parsed.transactionSetHeader = {
          transactionSetIdentifierCode: elements[1],
          transactionSetControlNumber: elements[2],
        };
        break;

      case "BHT":
        parsed.beginningOfHierarchicalTransaction = {
          hierarchicalStructureCode: elements[1],
          transactionSetPurposeCode: elements[2],
          referenceIdentification: elements[3],
          transactionSetCreationDate: elements[4],
          transactionSetCreationTime: formatEdiTime(elements[5]),
          claimOrEncounterIdentifier: elements[6],
        };
        break;

      case "NM1":
        parsed.entityName = {
          entityIdentifierCode: elements[1],
          entityTypeQualifier: elements[2],
          nameLastOrOrganizationName: elements[3],
          nameFirst: elements[4],
          nameMiddle: elements[5],
          namePrefix: elements[6],
          nameSuffix: elements[7],
          identificationCodeQualifier: elements[8],
          identificationCode: elements[9],
        };
        break;

      case "N3":
        parsed.addressInformation = {
          addressInformation: elements[1],
          addressInformation2: elements[2],
        };
        break;

      case "N4":
        parsed.geographicLocation = {
          cityName: elements[1],
          stateOrProvinceCode: elements[2],
          postalCode: elements[3],
          countryCode: elements[4],
        };
        break;

      case "DMG":
        parsed.demographicInformation = {
          dateTimePeriodFormatQualifier: elements[1],
          dateTimePeriod: elements[2],
          genderCode: elements[3],
          maritalStatusCode: elements[4],
        };
        break;

      case "CLM":
        parsed.claimInformation = {
          claimSubmitterIdentifier: elements[1],
          monetaryAmount: elements[2],
          claimFilingIndicatorCode: elements[3],
          nonInstitutionalClaimTypeCode: elements[4],
          healthCareServiceLocationInformation: elements[5],
          relatedCauseInformation: elements[6],
          specialProgramIndicator: elements[7],
          claimFrequencyTypeCode: elements[8],
        };
        break;

      case "HI":
        parsed.healthCareDiagnosisCode = {
          healthCareCodeInformation: elements.slice(1).map((code) => ({
            codeListQualifierCode: code.split(this.subElementSeparator)[0],
            industryCode: code.split(this.subElementSeparator)[1],
          })),
        };
        break;

      case "LX":
        parsed.assignedNumber = {
          assignedNumber: elements[1],
        };
        break;

      case "SV1":
        parsed.professionalService = {
          compositeMedicalProcedureIdentifier: {
            productServiceIdQualifier: elements[1]?.split(
              this.subElementSeparator
            )[0],
            productServiceId: elements[1]?.split(this.subElementSeparator)[1],
          },
          lineItemChargeAmount: elements[2],
          unitOrBasisForMeasurementCode: elements[3],
          serviceUnitCount: elements[4],
          placeOfServiceCode: elements[5],
          compositeDiagnosisCodePointer: elements[6],
        };
        break;

      case "DTP":
        parsed.dateTimePeriod = {
          dateTimeQualifier: elements[1],
          dateTimePeriodFormatQualifier: elements[2],
          dateTimePeriod: formatEdiDate(elements[9]),
        };
        break;

      case "REF":
        parsed.referenceInformation = {
          referenceIdentificationQualifier: elements[1],
          referenceIdentification: elements[2],
          description: elements[3],
        };
        break;

      case "IEA":
        parsed.interchangeControlTrailer = {
          numberOfIncludedFunctionalGroups: elements[1],
          interchangeControlNumber: elements[2],
        };
        break;

      case "GE":
        parsed.functionalGroupTrailer = {
          numberOfIncludedTransactionSets: elements[1],
          groupControlNumber: elements[2],
        };
        break;

      case "SE":
        parsed.transactionSetTrailer = {
          numberOfIncludedSegments: elements[1],
          transactionSetControlNumber: elements[2],
        };
        break;

      default:
        // Generic parsing for unknown segments
        parsed.elements = elements.slice(1).map((elem, idx) => ({
          position: idx + 1,
          value: elem,
        }));
    }

    return parsed;
  }

  getSegmentDescription(segmentId) {
    const descriptions = {
      ISA: "Interchange Control Header",
      GS: "Functional Group Header",
      ST: "Transaction Set Header",
      BHT: "Beginning of Hierarchical Transaction",
      NM1: "Entity Name",
      N3: "Address Information",
      N4: "Geographic Location",
      DMG: "Demographic Information",
      CLM: "Claim Information",
      HI: "Health Care Diagnosis Code",
      LX: "Assigned Number",
      SV1: "Professional Service",
      SV2: "Institutional Service",
      DTP: "Date/Time/Period",
      REF: "Reference Information",
      AMT: "Monetary Amount",
      SBR: "Subscriber Information",
      PAT: "Patient Information",
      IEA: "Interchange Control Trailer",
      GE: "Functional Group Trailer",
      SE: "Transaction Set Trailer",
    };
    return descriptions[segmentId] || `Segment ${segmentId}`;
  }

  parseInterchange() {
    const isa = this.segments.find((s) => s.id === "ISA");
    const iea = this.segments.find((s) => s.id === "IEA");

    if (isa && iea) {
      this.parsedData.interchange = {
        header: isa.parsed,
        trailer: iea.parsed,
        sender: isa.parsed.interchangeControlHeader?.interchangeSenderId,
        receiver: isa.parsed.interchangeControlHeader?.interchangeReceiverId,
        date: isa.parsed.interchangeControlHeader?.interchangeDate,
        controlNumber:
          isa.parsed.interchangeControlHeader?.interchangeControlNumber,
      };
    }
  }

  parseFunctionalGroups() {
    const groups = [];
    let currentGroup = null;

    for (const segment of this.segments) {
      if (segment.id === "GS") {
        if (currentGroup) {
          groups.push(currentGroup);
        }
        currentGroup = {
          header: segment.parsed,
          transactions: [],
        };
      } else if (segment.id === "GE") {
        if (currentGroup) {
          currentGroup.trailer = segment.parsed;
          groups.push(currentGroup);
          currentGroup = null;
        }
      } else if (currentGroup && segment.id === "ST") {
        const transaction = {
          header: segment.parsed,
          segments: [],
        };
        currentGroup.transactions.push(transaction);
      } else if (currentGroup && currentGroup.transactions.length > 0) {
        const lastTransaction =
          currentGroup.transactions[currentGroup.transactions.length - 1];
        if (segment.id !== "SE") {
          lastTransaction.segments.push(segment);
        } else {
          lastTransaction.trailer = segment.parsed;
        }
      }
    }

    if (currentGroup) {
      groups.push(currentGroup);
    }

    this.parsedData.functionalGroups = groups;
  }

  parseTransactions() {
    this.parsedData.transactions = [];

    for (const group of this.parsedData.functionalGroups) {
      for (const transaction of group.transactions) {
        const transactionType =
          transaction.header.transactionSetHeader?.transactionSetIdentifierCode;
        this.parsedData.transactions.push({
          type: transactionType,
          typeDescription: this.getTransactionDescription(transactionType),
          header: transaction.header,
          trailer: transaction.trailer,
          segments: transaction.segments,
          group: group.header.functionalGroupHeader?.functionalIdentifierCode,
        });
      }
    }
  }

  getTransactionDescription(code) {
    const descriptions = {
      837: "Healthcare Claim",
      835: "Healthcare Claim Payment/Advice",
      834: "Benefit Enrollment and Maintenance",
      270: "Eligibility, Coverage or Benefit Inquiry",
      271: "Eligibility, Coverage or Benefit Response",
      276: "Health Care Claim Status Request",
      277: "Health Care Claim Status Notification",
      278: "Health Care Services Review",
      820: "Payment Order/Remittance Advice",
      997: "Functional Acknowledgment",
    };
    return descriptions[code] || `Transaction ${code}`;
  }

  generateSummary() {
    return {
      totalSegments: this.segments.length,
      totalTransactions: this.parsedData.transactions.length,
      totalFunctionalGroups: this.parsedData.functionalGroups.length,
      transactionTypes: [
        ...new Set(this.parsedData.transactions.map((t) => t.type)),
      ],
      segmentTypes: [...new Set(this.segments.map((s) => s.id))].sort(),
    };
  }
}
