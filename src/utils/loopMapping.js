/**
 * Maps X12 segments to loop IDs and names
 * Based on X12 EDI standard loop structures
 */

export const getLoopId = (segment, loopIndex, previousLoops) => {
  const segmentId = segment.id;
  const elements = segment.elements || [];

  // Get entity identifier code for NM1 segments
  const getEntityCode = () => {
    if (segmentId === "NM1" && elements.length > 1) {
      return elements[1];
    }
    return null;
  };

  // Map based on segment type and context
  switch (segmentId) {
    case "NM1": {
      const entityCode = getEntityCode();
      const has2000A = previousLoops.some((l) => l.loopId?.startsWith("2000A"));
      const has2000B = previousLoops.some((l) => l.loopId?.startsWith("2000B"));

      const entityLoopMap = {
        41: "1000A",
        40: "1000B",
        85: has2000A ? "2010AA" : "2000A",
        87: "2010AB",
        PE: "2010AC",
        PR: has2000B ? "2010BB" : "1000A",
        IL: "2010BA",
        QC: "2010CA",
        77: "2010CA",
        82: "2010AA",
        DN: "2010AA",
      };

      if (entityCode && entityLoopMap[entityCode]) {
        return entityLoopMap[entityCode];
      }

      if (entityCode === "85" && !has2000A) {
        return "2000A";
      }
      if (entityCode === "PR" && has2000B) {
        return "2010BB";
      }
      // Default NM1 loops
      if (loopIndex === 1) return "1000A";
      if (loopIndex === 2) return "1000B";
      return `2010${String.fromCharCode(64 + (loopIndex % 26))}`;
    }

    case "N1":
      return "1000A";

    case "SBR":
      return "2000B"; // Subscriber Information

    case "PAT":
      return "2000C"; // Patient Information

    case "CLM":
    case "CLP":
      return "2300"; // Claim Information

    case "LX":
      return "2400"; // Service Line

    case "HI":
      return "2300"; // Claim Level Diagnosis (part of 2300)

    case "SV1":
    case "SV2":
      return "2400"; // Service Line Detail (part of 2400)

    case "PRV":
      // Provider information - context dependent
      if (previousLoops.some((l) => l.loopId === "2000A")) {
        return "2010AA";
      }
      return "2000A";

    case "REF":
    case "DTP":
    case "N3":
    case "N4":
      // These are usually part of parent loops
      const lastLoop = previousLoops[previousLoops.length - 1];
      return lastLoop?.loopId || "2000";

    case "HL": {
      const hierarchicalCode = elements[2];
      const hlMap = {
        19: "2000A",
        20: "2000A",
        21: "2000B",
        22: "2000C",
        23: "2000D",
        24: "2000E",
        25: "2000F",
      };
      if (hlMap[hierarchicalCode]) {
        return hlMap[hierarchicalCode];
      }
      return "2000";
    }

    case "AK1":
      return "1000";

    case "AK2":
      return "2000";

    case "IK3":
    case "AK3":
      return "2100";

    case "IK4":
    case "AK4":
      return "2110";

    case "IK5":
      return "2000";

    case "AK9":
      return "1000";

    default:
      // Try to determine from previous context
      const prevLoop = previousLoops[previousLoops.length - 1];
      return prevLoop?.loopId || `LOOP${loopIndex}`;
  }
};

export const getLoopName = (loopId, segment) => {
  const loopNameMap = {
    "1000A": "Submitter Identification",
    "1000B": "Receiver Identification",
    1000: "Functional Group Header",
    "2000A": "Billing Provider",
    "2000B": "Subscriber Information",
    "2000C": "Patient Information",
    "2000D": "Dependent Information",
    "2000E": "Additional Information",
    "2000F": "Service Provider",
    2000: "Functional Group Transaction",
    "2010AA": "Billing Provider Name",
    "2010AB": "Pay-to Provider Name",
    "2010AC": "Pay-to Plan Name",
    "2010BA": "Subscriber Name",
    "2010BB": "Payer Name",
    "2010CA": "Patient Name",
    2100: "Segment Error Detail",
    2110: "Element Error Detail",
    2300: "Claim Information",
    2400: "Service Line",
  };

  // If we have a specific name, use it
  if (loopNameMap[loopId]) {
    return loopNameMap[loopId];
  }

  // Otherwise, try to derive from segment
  if (segment) {
    const segmentId = segment.id;
    if (
      segmentId === "NM1" &&
      segment.elements &&
      segment.elements.length > 1
    ) {
      const entityCode = segment.elements[1];
      const entityNames = {
        41: "Submitter Identification",
        40: "Receiver Identification",
        85: "Billing Provider Identification",
        87: "Pay-to Provider Identification",
        PE: "Pay-to Plan Identification",
        PR: "Payer Identification",
        IL: "Subscriber Identification",
        QC: "Patient Identification",
        77: "Service Location Identification",
        82: "Rendering Provider Identification",
        DN: "Referring Provider Identification",
      };
      if (entityNames[entityCode]) {
        return entityNames[entityCode];
      }
    }
    const segmentNames = {
      NM1: "Entity Name",
      SBR: "Subscriber Information",
      PAT: "Patient Information",
      CLM: "Claim Information",
      CLP: "Claim Payment Information",
      LX: "Service Line",
      HI: "Diagnosis Information",
      SV1: "Service Line Detail",
      SV2: "Service Line Detail",
      PRV: "Provider Information",
      HL: "Hierarchical Level",
      AK1: "Functional Group Header",
      AK2: "Transaction Set Header",
      AK3: "Segment Error",
      AK4: "Element Error",
      AK5: "Transaction Set Response",
      AK9: "Functional Group Response",
      IK3: "Segment Error",
      IK4: "Element Error",
      IK5: "Transaction Set Response",
    };
    return segmentNames[segmentId] || `${segmentId} Loop`;
  }

  return "Loop";
};
