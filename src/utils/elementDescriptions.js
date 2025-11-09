/**
 * Element descriptions for X12 EDI segments
 * Maps element positions to human-readable descriptions
 */

export const getElementDescription = (segmentId, position) => {
  const descriptions = elementDescriptions[segmentId];
  if (!descriptions) return `Element ${position}`;
  return descriptions[position] || `Element ${position}`;
};

export const getAllElementDescriptions = (segmentId) => {
  return elementDescriptions[segmentId] || {};
};

/**
 * Check if an element at a given position is a date field
 */
export const isDateElement = (segmentId, position) => {
  const dateElements = {
    ISA: [9],
    GS: [4],
    BHT: [4],
    DMG: [2],
    PAT: [6],
    // Note: DTP[3] is handled specially based on format qualifier
  };
  return dateElements[segmentId]?.includes(position) || false;
};

/**
 * Check if an element might be a date based on segment type and value
 * Used for segments where date format is determined by a qualifier
 */
export const mightBeDate = (segmentId, position, value) => {
  if (!value || typeof value !== "string") return false;

  // Check if value looks like a date (6 or 8 digits)
  const isNumericDate = /^\d{6}$/.test(value) || /^\d{8}$/.test(value);

  if (segmentId === "DMG" && position === 2 && isNumericDate) return true;
  if (segmentId === "PAT" && position === 6 && isNumericDate) return true;
  if (segmentId === "DTP" && position === 3 && isNumericDate) return true;

  return false;
};

/**
 * Check if an element at a given position is a time field
 */
export const isTimeElement = (segmentId, position) => {
  const timeElements = {
    ISA: [10],
    GS: [5],
    BHT: [5],
  };
  return timeElements[segmentId]?.includes(position) || false;
};

const elementDescriptions = {
  ISA: {
    1: "Authorization Information Qualifier",
    2: "Authorization Information",
    3: "Security Information Qualifier",
    4: "Security Information",
    5: "Interchange ID Qualifier",
    6: "Interchange Sender ID",
    7: "Interchange ID Qualifier",
    8: "Interchange Receiver ID",
    9: "Interchange Date",
    10: "Interchange Time",
    11: "Interchange Control Standards Identifier",
    12: "Interchange Control Version Number",
    13: "Interchange Control Number",
    14: "Acknowledgment Requested",
    15: "Usage Indicator",
    16: "Component Element Separator",
  },
  IEA: {
    1: "Number of Included Functional Groups",
    2: "Interchange Control Number",
  },
  GS: {
    1: "Functional Identifier Code",
    2: "Application Sender's Code",
    3: "Application Receiver's Code",
    4: "Date",
    5: "Time",
    6: "Group Control Number",
    7: "Responsible Agency Code",
    8: "Version / Release / Industry Identifier",
  },
  GE: {
    1: "Number of Transaction Sets Included",
    2: "Group Control Number",
  },
  ST: {
    1: "Transaction Set Identifier Code",
    2: "Transaction Set Control Number",
  },
  SE: {
    1: "Number of Included Segments",
    2: "Transaction Set Control Number",
  },
  BHT: {
    1: "Hierarchical Structure Code",
    2: "Transaction Set Purpose Code",
    3: "Reference Identification",
    4: "Date",
    5: "Time",
    6: "Claim or Encounter Identifier",
  },
  NM1: {
    1: "Entity Identifier Code",
    2: "Entity Type Qualifier",
    3: "Name Last or Organization Name",
    4: "Name First",
    5: "Name Middle",
    6: "Name Prefix",
    7: "Name Suffix",
    8: "Identification Code Qualifier",
    9: "Identification Code",
    10: "Entity Relationship Code",
    11: "Entity Identifier Code",
  },
  N1: {
    1: "Entity Identifier Code",
    2: "Name",
    3: "Identification Code Qualifier",
    4: "Identification Code",
    5: "Entity Relationship Code",
    6: "Entity Identifier Code",
    7: "Entity Identifier Code",
    8: "Entity Identifier Code",
  },
  N2: {
    1: "Additional Name Information",
    2: "Additional Name Information",
  },
  N3: {
    1: "Address Information",
    2: "Address Information",
  },
  N4: {
    1: "City Name",
    2: "State or Province Code",
    3: "Postal Code",
    4: "Country Code",
  },
  HL: {
    1: "Hierarchical ID Number",
    2: "Hierarchical Parent ID Number",
    3: "Hierarchical Level Code",
    4: "Hierarchical Child Code",
  },
  PER: {
    1: "Contact Function Code",
    2: "Name",
    3: "Communication Number Qualifier",
    4: "Communication Number",
    5: "Communication Number Qualifier",
    6: "Communication Number",
    7: "Communication Number Qualifier",
    8: "Communication Number",
  },
  DMG: {
    1: "Date Time Period Format Qualifier",
    2: "Date Time Period",
    3: "Gender Code",
    4: "Marital Status Code",
  },
  CLM: {
    1: "Claim Submitler's Identifier",
    2: "Monetary Amount",
    3: "Claim Filing Indicator Code",
    4: "Non-Institutional Claim Type Code",
    5: "Health Care Service Location Information",
    6: "Related Cause Information",
    7: "Special Program Indicator",
    8: "Claim Frequency Type Code",
    9: "Patient Status Code",
    10: "Related Cause Code",
    11: "Claim Submission Reason Code",
  },
  CLP: {
    1: "Claim Control Number",
    2: "Claim Status Code",
    3: "Total Claim Charge Amount",
    4: "Claim Payment Amount",
    5: "Patient Responsibility Amount",
    6: "Claim Filing Indicator Code",
    7: "Payer Claim Control Number",
    8: "Facility Type Code",
    9: "Claim Frequency Code",
    10: "Patient Status Code",
    11: "Diagnosis Related Group (DRG) Code",
    12: "Diagnosis Related Group (DRG) Weight",
    13: "Discharge Fraction",
  },
  HI: {
    1: "Health Care Code Information",
  },
  LX: {
    1: "Assigned Number",
  },
  SV1: {
    1: "Composite Medical Procedure Identifier",
    2: "Line Item Charge Amount",
    3: "Unit or Basis for Measurement Code",
    4: "Service Unit Count",
    5: "Place of Service Code",
    6: "Composite Diagnosis Code Pointer",
    7: "Monetary Amount",
    8: "Yes/No Condition or Response Code",
  },
  SV2: {
    1: "Service Line Revenue Code",
    2: "Line Item Charge Amount",
    3: "Unit or Basis for Measurement Code",
    4: "Service Unit Count",
    5: "Unit Rate",
    6: "Monetary Amount",
    7: "Yes/No Condition or Response Code",
  },
  DTP: {
    1: "Date Time Qualifier",
    2: "Date Time Period Format Qualifier",
    3: "Date Time Period",
  },
  REF: {
    1: "Reference Identification Qualifier",
    2: "Reference Identification",
    3: "Description",
  },
  SBR: {
    1: "Payer Responsibility Sequence Number Code",
    2: "Individual Relationship Code",
    3: "Reference Identification",
    4: "Name",
    5: "Insurance Type Code",
    6: "Claim Filing Indicator Code",
    7: "Claim Filing Indicator Code",
    8: "Claim Filing Indicator Code",
    9: "Claim Filing Indicator Code",
  },
  PAT: {
    1: "Individual Relationship Code",
    2: "Patient Location Code",
    3: "Employment Status Code",
    4: "Student Status Code",
    5: "Date Time Period Format Qualifier",
    6: "Date Time Period",
    7: "Unit or Basis for Measurement Code",
    8: "Weight",
    9: "Yes/No Condition or Response Code",
  },
  AMT: {
    1: "Amount Qualifier Code",
    2: "Monetary Amount",
    3: "Credit/Debit Flag Code",
  },
  PRV: {
    1: "Provider Code",
    2: "Reference Identification Qualifier",
    3: "Reference Identification",
  },
  BPR: {
    1: "Transaction Handling Code",
    2: "Total Payment Amount",
    3: "Credit or Debit Flag Code",
    4: "Payment Method Code",
    5: "Payment Format Code",
    6: "Sender DFI Qualifier",
    7: "Sender DFI Identifier",
    8: "Sender Account Number Qualifier",
    9: "Sender Account Number",
    10: "Originating Company Identifier",
    11: "Originating Company Supplemental Code",
    12: "Receiver DFI Qualifier",
    13: "Receiver DFI Identifier",
    14: "Receiver Account Number Qualifier",
    15: "Receiver Account Number",
    16: "Disbursement Method Code",
    17: "Payment Date",
    18: "Trace Type Code",
    19: "Trace Number",
    20: "Trace Originating Company Identifier",
    21: "Trace Originating Company Supplemental Code",
    22: "Remittance Delivery Method Code",
    23: "Remittance Delivery Method Details",
    24: "Remittance Delivery Additional Identifier",
  },
  BGN: {
    1: "Transaction Set Purpose Code",
    2: "Reference Identification",
    3: "Date",
    4: "Time",
    5: "Time Code",
    6: "Reference Identification 2",
    7: "Transaction Type Code",
    8: "Action Code",
  },
  TRN: {
    1: "Trace Type Code",
    2: "Reference Identification",
    3: "Originating Company Identifier",
    4: "Reference Identification 2",
  },
  STC: {
    1: "Status Information",
    2: "Status Category Code",
    3: "Status Code",
    4: "Date",
    5: "Action Code",
    6: "Monetary Amount",
    7: "Notification Indicator",
    8: "Follow-up Action Code",
  },
  EB: {
    1: "Eligibility or Benefit Information",
    2: "Coverage Level Code",
    3: "Service Type Code",
    4: "Insurance Type Code",
    5: "Plan Coverage Description",
    6: "Time Period Qualifier",
    7: "Benefit Amount",
    8: "Percent",
    9: "Quantity Qualifier",
    10: "Quantity",
    11: "Authorization Indicator",
    12: "In Plan Network Indicator",
    13: "Emergency Services Indicator",
    14: "Prescription Drug Service Indicator",
    15: "Vision Care Indicator",
  },
  AAA: {
    1: "Reject Reason Code",
    2: "Follow-up Action Code",
    3: "Follow-up Action Code Reason",
    4: "Reject Reason Text",
  },
  MSG: {
    1: "Free-form Message Text",
    2: "Printer Carriage Control Code",
    3: "Number",
  },
  DTM: {
    1: "Date/Time Qualifier",
    2: "Date/Time Period Format Qualifier",
    3: "Date/Time Period",
    4: "Date/Time Period 2",
  },
  SVC: {
    1: "Composite Medical Procedure Identifier",
    2: "Line Item Charge Amount",
    3: "Line Item Provider Payment Amount",
    4: "Revenue/Procedure Code",
    5: "Unit or Basis for Measurement Code",
    6: "Service Quantity",
    7: "Composite Diagnosis Code Pointer",
    8: "Monetary Amount",
    9: "Monetary Amount 2",
    10: "Reference Identification",
  },
  CAS: {
    1: "Adjustment Group Code",
    2: "Adjustment Reason Code",
    3: "Adjustment Amount",
    4: "Adjustment Quantity",
    5: "Adjustment Reason Code 2",
    6: "Adjustment Amount 2",
    7: "Adjustment Quantity 2",
    8: "Adjustment Reason Code 3",
    9: "Adjustment Amount 3",
    10: "Adjustment Quantity 3",
    11: "Adjustment Reason Code 4",
    12: "Adjustment Amount 4",
    13: "Adjustment Quantity 4",
    14: "Adjustment Reason Code 5",
    15: "Adjustment Amount 5",
    16: "Adjustment Quantity 5",
    17: "Adjustment Reason Code 6",
    18: "Adjustment Amount 6",
    19: "Adjustment Quantity 6",
  },
  PLB: {
    1: "Provider Adjustment Identifier",
    2: "Fiscal Period Date",
    3: "Adjustment Amount",
    4: "Provider Adjustment Identifier 2",
    5: "Adjustment Amount 2",
    6: "Provider Adjustment Identifier 3",
    7: "Adjustment Amount 3",
    8: "Provider Adjustment Identifier 4",
    9: "Adjustment Amount 4",
    10: "Provider Adjustment Identifier 5",
    11: "Adjustment Amount 5",
    12: "Provider Adjustment Identifier 6",
    13: "Adjustment Amount 6",
  },
  SVD: {
    1: "Other Payer Primary Identifier",
    2: "Service Line Paid Amount",
    3: "Service Line Procedure Code",
    4: "Service Line Revenue Code",
    5: "Units of Service Paid",
  },
  NTE: {
    1: "Note Reference Code",
    2: "Description",
    3: "Description 2",
  },
  QTY: {
    1: "Quantity Qualifier",
    2: "Quantity",
    3: "Composite Unit of Measure",
    4: "Quantity 2",
  },
  TSR: {
    1: "Trace Type Code",
    2: "Trace Number",
    3: "Trace Originating Company Identifier",
    4: "Trace Originating Company Supplemental Code",
  },
  IK3: {
    1: "Segment ID Code",
    2: "Segment Position in Transaction Set",
    3: "Loop Identifier Code",
    4: "Segment Syntax Error Code",
    5: "Segment Syntax Error Code 2",
  },
  IK4: {
    1: "Element Position in Segment",
    2: "Component Data Element Position",
    3: "Element Syntax Error Code",
    4: "Element Copy",
  },
  IK5: {
    1: "Acknowledgment Code",
    2: "Implementation Transaction Set Syntax Error Code",
    3: "Implementation Transaction Set Syntax Error Code 2",
    4: "Implementation Transaction Set Syntax Error Code 3",
    5: "Implementation Transaction Set Syntax Error Code 4",
    6: "Implementation Transaction Set Syntax Error Code 5",
  },
  AK1: {
    1: "Functional Group ID Code",
    2: "Group Control Number",
    3: "Responsible Agency Code",
    4: "Version/Release/Industry Code",
  },
  AK2: {
    1: "Transaction Set ID Code",
    2: "Transaction Set Control Number",
    3: "Implementation Convention Reference",
  },
  AK3: {
    1: "Segment ID Code",
    2: "Segment Position in Transaction Set",
    3: "Loop Identifier Code",
    4: "Segment Syntax Error Code",
    5: "Segment Syntax Error Code 2",
  },
  AK4: {
    1: "Element Position in Segment",
    2: "Component Data Element Position",
    3: "Element Syntax Error Code",
    4: "Element Copy",
  },
  AK5: {
    1: "Acknowledgment Code",
    2: "Transaction Set Syntax Error Code",
    3: "Transaction Set Syntax Error Code 2",
    4: "Transaction Set Syntax Error Code 3",
    5: "Transaction Set Syntax Error Code 4",
  },
  AK9: {
    1: "Functional Group Acknowledgment Code",
    2: "Number of Transaction Sets Included",
    3: "Number of Received Transaction Sets",
    4: "Number of Accepted Transaction Sets",
    5: "Functional Group Syntax Error Code",
    6: "Functional Group Syntax Error Code 2",
    7: "Functional Group Syntax Error Code 3",
    8: "Functional Group Syntax Error Code 4",
    9: "Functional Group Syntax Error Code 5",
  },
};
