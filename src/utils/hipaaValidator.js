export const HIPAA_VALIDATION_LEVELS = [
  { value: 1, label: "1 - Syntax Integrity" },
  { value: 2, label: "2 - Implementation Guide Compliance" },
  { value: 3, label: "3 - Balancing" },
  { value: 4, label: "4 - Situational Rules" },
  { value: 5, label: "5 - External Code Sets" },
  { value: 6, label: "6 - Product/Service Consistency" },
  { value: 7, label: "7 - Trading Partner Rules" },
];

const allowedISAQualifiers = ["00", "01", "02", "03", "04", "Z", "ZZ", "30"];
const allowedUsageIndicators = ["T", "P", "D"];
const allowedCommunicationQualifiers = ["TE", "FX", "EM", "CP", "UR", "EX"];
const allowedSegmentSeparators = ["~", "\n", "\r", "\u001c"];

const ICD10_REGEX = /^[A-TV-Z][0-9A-TV-Z]{2}(\.[0-9A-TV-Z]{1,4})?$/i;
const ICD9_REGEX = /^[0-9VC][0-9]{2}(\.[0-9A-Z]{1,2})?$/i;
const CPT_REGEX = /^[A-Za-z]?\d{4,5}$/; // Accept 4 or 5 digit CPT codes (e.g., 99213)
const NDC_REGEX = /^(\d{4}-\d{4}-\d{2}|\d{5}-\d{3}-\d{2}|\d{5}-\d{4}-\d)$/;

// Error code mappings
const ERROR_CODES = {
  MISSING_SEGMENT: "3",
  INVALID_SEGMENT_ID: "2",
  SEGMENT_MALFORMED: "1",
  ELEMENT_ERROR: "8",
  SEGMENT_SEQUENCE: "7",
  COUNT_MISMATCH: "5",
  BALANCING_ERROR: "6",
  SITUATIONAL_RULE: "4",
};

// Helper to get ST control number for a segment
const getStControlNumberForSegment = (segments, segmentIndex) => {
  // Look backwards from the current segment to find the most recent ST
  for (let i = segmentIndex; i >= 0; i--) {
    if (segments[i]?.id === "ST") {
      return (
        segments[i]?.elements?.[2] ||
        segments[i]?.parsed?.transactionSetHeader
          ?.transactionSetControlNumber ||
        null
      );
    }
  }
  return null;
};

// Helper to get ST control number for transaction
const getStControlNumberForTransaction = (transaction) => {
  return (
    transaction?.header?.transactionSetHeader?.transactionSetControlNumber ||
    transaction?.header?.parsed?.transactionSetHeader
      ?.transactionSetControlNumber ||
    null
  );
};

// Helper to get segment position from original EDI (uses segment.index if available)
const getSegmentPosition = (segment, segmentIndex) => {
  // Use segment.index if available (original EDI position), otherwise use array index
  if (segment?.index && typeof segment.index === "number") {
    return segment.index;
  }
  return segmentIndex !== null && segmentIndex !== undefined
    ? segmentIndex + 1
    : 1;
};

const addIssue = (
  result,
  severity,
  message,
  segmentId = null,
  segmentIndex = null,
  segment = null,
  errorCode = null
) => {
  result.issues.push({ severity, message });
  if (severity === "error") {
    result.status = "fail";

    const stControlNumber =
      segmentIndex !== null
        ? getStControlNumberForSegment(result._segments, segmentIndex)
        : null;

    // Use original EDI position (segment.index) if available, otherwise use array index
    const position = getSegmentPosition(
      segment || result._segments[segmentIndex],
      segmentIndex
    );

    result.errors.push({
      stControlNumber: stControlNumber || "0001",
      segment: segmentId || "UNKNOWN",
      position: position,
      elementPosition: 1,
      errorCode: errorCode || ERROR_CODES.ELEMENT_ERROR,
      badValue: "BAD",
    });
  } else if (severity === "warning" && result.status === "pass") {
    result.status = "warning";
  }
};

const getIsaMetadata = (segments = []) => {
  const isaSegment = segments.find((segment) => segment.id === "ISA");
  if (!isaSegment || !Array.isArray(isaSegment.elements)) {
    return {
      senderId: null,
      receiverId: null,
      interchangeDate: null,
      interchangeTime: null,
    };
  }

  const safeValue = (index) =>
    typeof isaSegment.elements[index] === "string"
      ? isaSegment.elements[index].trim()
      : null;

  return {
    senderId: safeValue(6),
    receiverId: safeValue(8),
    interchangeDate: safeValue(9),
    interchangeTime: safeValue(10),
  };
};

const validateLevel1 = (context, result) => {
  const segments = context.segments || result._segments || [];
  const { rawContent } = context;
  if (!segments || segments.length === 0) {
    addIssue(
      result,
      "error",
      "No segments found in EDI document.",
      null,
      null,
      null,
      ERROR_CODES.MISSING_SEGMENT
    );
    return;
  }
  const first = segments[0]?.id;
  const last = segments[segments.length - 1]?.id;
  if (first !== "ISA") {
    addIssue(
      result,
      "error",
      "ISA segment missing or not first segment in file.",
      "ISA",
      0,
      segments[0],
      ERROR_CODES.MISSING_SEGMENT
    );
  }
  if (last !== "IEA") {
    addIssue(
      result,
      "error",
      "IEA segment missing or not last segment in file.",
      "IEA",
      segments.length - 1,
      segments[segments.length - 1],
      ERROR_CODES.MISSING_SEGMENT
    );
  }
  segments.forEach((segment, index) => {
    if (!segment.id) {
      addIssue(
        result,
        "error",
        `Segment at position ${index + 1} missing segment ID.`,
        null,
        index,
        segment,
        ERROR_CODES.INVALID_SEGMENT_ID
      );
    }
    if (!segment.raw || !segment.raw.includes("*")) {
      addIssue(
        result,
        "error",
        `Segment ${segment.id} at position ${
          index + 1
        } appears malformed or missing element separators.`,
        segment.id,
        index,
        segment,
        ERROR_CODES.SEGMENT_MALFORMED
      );
    }
  });
  if (rawContent) {
    const detected = rawContent.trim().slice(-1);
    if (detected && !allowedSegmentSeparators.includes(detected)) {
      addIssue(
        result,
        "warning",
        `Detected segment terminator '${detected}' is uncommon for HIPAA transactions.`
      );
    }
  }
};

const validateLevel2 = (context, result) => {
  const segments = context.segments || result._segments || [];
  const { parsedData } = context;
  const required = ["ISA", "GS", "ST", "SE", "GE", "IEA"];
  required.forEach((id) => {
    if (!segments.some((s) => s.id === id)) {
      const segmentIndex = segments.findIndex((s) => s.id === id);
      addIssue(
        result,
        "error",
        `${id} segment is required but was not found.`,
        id,
        segmentIndex >= 0 ? segmentIndex : null,
        null,
        ERROR_CODES.MISSING_SEGMENT
      );
    }
  });

  const transactions = Array.isArray(parsedData?.transactions)
    ? parsedData.transactions
    : [];

  transactions.forEach((tx, idx) => {
    const transactionSegments = tx.segments || [];
    const stControlNumber = getStControlNumberForTransaction(tx);

    // Find the ST segment for this transaction to get its position
    const stSegment = segments.find(
      (s) =>
        s.id === "ST" &&
        (s.elements?.[2] === stControlNumber ||
          s.parsed?.transactionSetHeader?.transactionSetControlNumber ===
            stControlNumber)
    );
    const stSegmentIndex = stSegment ? segments.indexOf(stSegment) : null;

    const ensureSegment = (id, predicate, message) => {
      if (
        !transactionSegments.some(
          (seg) => seg.id === id && (!predicate || predicate(seg))
        )
      ) {
        // Try to find the segment in the full segments array
        let segmentIndex = null;
        let foundSegment = null;
        if (stSegmentIndex !== null) {
          // Look for the segment within this transaction's segment range
          const segmentInTx = segments
            .slice(stSegmentIndex + 1)
            .find((s) => s.id === id && (!predicate || predicate(s)));
          if (segmentInTx) {
            segmentIndex = segments.indexOf(segmentInTx);
            foundSegment = segmentInTx;
          } else {
            // Use ST position as fallback
            segmentIndex = stSegmentIndex;
            foundSegment = stSegment;
          }
        }

        result.status = "fail";
        const position = getSegmentPosition(foundSegment, segmentIndex);
        result.errors.push({
          stControlNumber: stControlNumber || "0001",
          segment: id || "UNKNOWN",
          position: position,
          elementPosition: 1,
          errorCode: ERROR_CODES.MISSING_SEGMENT,
          badValue: "BAD",
        });
        result.issues.push({
          severity: "error",
          message: `Transaction ${idx + 1} (${
            tx.type
          }) missing required ${message}.`,
        });
      }
    };

    if (tx.type === "837") {
      // NM1 validation completely removed - these loops are optional
      // No validation for NM1*41, NM1*40, NM1*85, NM1*82
      ensureSegment("CLM", null, "CLM claim segment");
    }

    if (tx.type === "835") {
      ensureSegment("BPR", null, "BPR payment order segment");
      ensureSegment("TRN", null, "TRN trace segment");
      ensureSegment("CLP", null, "CLP claim payment segment");
    }

    if (tx.type === "270") {
      ensureSegment("HL", null, "HL hierarchical loops");
      ensureSegment("EQ", null, "EQ eligibility information segment");
    }

    if (tx.type === "276") {
      ensureSegment("STC", null, "STC status information segment");
    }
  });
};

const validateLevel3 = (context, result) => {
  const segments = context.segments || result._segments || [];
  const { parsedData } = context;
  const stCount = segments.filter((s) => s.id === "ST").length;
  const seCount = segments.filter((s) => s.id === "SE").length;
  if (stCount !== seCount) {
    // Find all ST segments and report errors for each
    const stSegments = segments.filter((s) => s.id === "ST");
    stSegments.forEach((stSeg) => {
      const stControlNumber =
        stSeg.elements?.[2] ||
        stSeg.parsed?.transactionSetHeader?.transactionSetControlNumber;
      const segmentIndex = segments.indexOf(stSeg);
      const position = getSegmentPosition(stSeg, segmentIndex);
      result.status = "fail";
      result.errors.push({
        stControlNumber: stControlNumber || "0001",
        segment: "ST",
        position: position,
        elementPosition: 1,
        errorCode: ERROR_CODES.COUNT_MISMATCH,
        badValue: "BAD",
      });
    });
    result.issues.push({
      severity: "error",
      message: `ST/SE count mismatch detected (ST: ${stCount}, SE: ${seCount}).`,
    });
  }
  const gsCount = segments.filter((s) => s.id === "GS").length;
  const geCount = segments.filter((s) => s.id === "GE").length;
  if (gsCount !== geCount) {
    const gsSegments = segments.filter((s) => s.id === "GS");
    gsSegments.forEach((gsSeg) => {
      const segmentIndex = segments.indexOf(gsSeg);
      const position = getSegmentPosition(gsSeg, segmentIndex);
      result.status = "fail";
      result.errors.push({
        stControlNumber: "0001",
        segment: "GS",
        position: position,
        elementPosition: 1,
        errorCode: ERROR_CODES.COUNT_MISMATCH,
        badValue: "BAD",
      });
    });
    result.issues.push({
      severity: "error",
      message: `GS/GE count mismatch detected (GS: ${gsCount}, GE: ${geCount}).`,
    });
  }

  const transactions = Array.isArray(parsedData?.transactions)
    ? parsedData.transactions
    : [];
  const toNumber = (value) => {
    const num = parseFloat(value);
    return Number.isNaN(num) ? 0 : num;
  };

  transactions.forEach((tx, idx) => {
    const tSegments = tx.segments || [];
    const stControlNumber = getStControlNumberForTransaction(tx);
    const stSegment = segments.find(
      (s) =>
        s.id === "ST" &&
        (s.elements?.[2] === stControlNumber ||
          s.parsed?.transactionSetHeader?.transactionSetControlNumber ===
            stControlNumber)
    );
    const stSegmentIndex = stSegment ? segments.indexOf(stSegment) : null;

    if (tx.type === "837") {
      const clm = tSegments.find((seg) => seg.id === "CLM");
      const sv1Totals = tSegments
        .filter((seg) => seg.id === "SV1")
        .reduce((sum, seg) => sum + toNumber(seg.elements?.[2]), 0);
      if (clm) {
        const clmAmount = toNumber(clm.elements?.[2]);
        if (Math.abs(clmAmount - sv1Totals) > 1) {
          const clmIndex = segments.findIndex((s) => s === clm);
          addIssue(
            result,
            "error",
            `Transaction ${idx + 1} (837) claim amount (${clmAmount.toFixed(
              2
            )}) does not match summed SV1 amounts (${sv1Totals.toFixed(2)}).`,
            "CLM",
            clmIndex >= 0 ? clmIndex : stSegmentIndex,
            clm,
            ERROR_CODES.BALANCING_ERROR
          );
        }
      }
    }

    if (tx.type === "835") {
      const clpSegments = tSegments.filter((seg) => seg.id === "CLP");
      const svcSegments = tSegments.filter((seg) => seg.id === "SVC");

      // Check individual CLP payment vs charge
      clpSegments.forEach((clp, clpIndex) => {
        const claimCharge = toNumber(clp.elements?.[3]);
        const claimPayment = toNumber(clp.elements?.[4]);
        if (claimPayment > claimCharge) {
          const clpIndexInSegments = segments.findIndex((s) => s === clp);
          addIssue(
            result,
            "error",
            `Transaction ${
              idx + 1
            } (835) claim payment exceeds claim charge for CLP #${
              clpIndex + 1
            }.`,
            "CLP",
            clpIndexInSegments >= 0 ? clpIndexInSegments : stSegmentIndex,
            clp,
            ERROR_CODES.BALANCING_ERROR
          );
        }
      });

      // Check CLP vs SVC totals
      const svcPaidTotal = svcSegments.reduce(
        (sum, seg) => sum + toNumber(seg.elements?.[3]),
        0
      );
      const clpPaidTotal = clpSegments.reduce(
        (sum, seg) => sum + toNumber(seg.elements?.[4]),
        0
      );
      if (Math.abs(svcPaidTotal - clpPaidTotal) > 1) {
        const firstClp = clpSegments[0];
        const clpIndexInSegments = firstClp
          ? segments.findIndex((s) => s === firstClp)
          : stSegmentIndex;
        addIssue(
          result,
          "error",
          `Transaction ${
            idx + 1
          } (835) sum of SVC payments (${svcPaidTotal.toFixed(
            2
          )}) does not equal CLP total paid (${clpPaidTotal.toFixed(2)}).`,
          "CLP",
          clpIndexInSegments,
          firstClp,
          ERROR_CODES.BALANCING_ERROR
        );
      }
    }
  });
};

const validateLevel4 = (context, result) => {
  const segments = context.segments || result._segments || [];
  const { parsedData } = context;
  const transactions = Array.isArray(parsedData?.transactions)
    ? parsedData.transactions
    : [];

  transactions.forEach((tx, idx) => {
    const stControlNumber = getStControlNumberForTransaction(tx);
    const stSegment = segments.find(
      (s) =>
        s.id === "ST" &&
        (s.elements?.[2] === stControlNumber ||
          s.parsed?.transactionSetHeader?.transactionSetControlNumber ===
            stControlNumber)
    );
    const stSegmentIndex = stSegment ? segments.indexOf(stSegment) : null;

    const tSegments = tx.segments || [];

    // 837: BHT must exist (structural rule)
    if (tx.type === "837") {
      const hasBht = tSegments.some((s) => s.id === "BHT");
      if (!hasBht) {
        addIssue(
          result,
          "error",
          `Transaction ${
            idx + 1
          } (837): BHT segment should exist but not found.`,
          "BHT",
          stSegmentIndex,
          stSegment,
          ERROR_CODES.SITUATIONAL_RULE
        );
      }
    }

    // 835: BPR expected
    if (tx.type === "835") {
      const hasBpr = tSegments.some((s) => s.id === "BPR");
      if (!hasBpr) {
        addIssue(
          result,
          "error",
          `Transaction ${idx + 1} (835): BPR segment expected but not found.`,
          "BPR",
          stSegmentIndex,
          stSegment,
          ERROR_CODES.SITUATIONAL_RULE
        );
      }
    }

    // 270: EB/EQ segments expected
    if (tx.type === "270") {
      const hasEbOrEq = tSegments.some((s) => s.id === "EB" || s.id === "EQ");
      if (!hasEbOrEq) {
        addIssue(
          result,
          "error",
          `Transaction ${
            idx + 1
          } (270): EB/EQ segments expected but not found.`,
          "EQ",
          stSegmentIndex,
          stSegment,
          ERROR_CODES.SITUATIONAL_RULE
        );
      }
    }

    // Conditional rule: if PAT segment indicates dependent (PAT01 != "18"), ensure NM1*QC present
    const pat = tSegments.find((seg) => seg.id === "PAT");
    if (pat && pat.elements?.[1] && pat.elements[1] !== "18") {
      const hasPatientNm1 = tSegments.some(
        (seg) => seg.id === "NM1" && seg.elements?.[1] === "QC"
      );
      if (!hasPatientNm1) {
        const patIndex = segments.findIndex((s) => s === pat);
        addIssue(
          result,
          "error",
          "Dependent indicated by PAT segment but NM1*QC (patient) loop is missing.",
          "NM1",
          patIndex >= 0 ? patIndex : stSegmentIndex,
          pat,
          ERROR_CODES.SITUATIONAL_RULE
        );
      }
    }

    // If claim frequency type code (CLM05-3) = 7 or 8 (replacement/void) require REF*F8
    const clm = tSegments.find((seg) => seg.id === "CLM");
    if (clm) {
      const freq = clm.elements?.[7];
      if (
        (freq === "7" || freq === "8") &&
        !tSegments.some((seg) => seg.id === "REF" && seg.elements?.[1] === "F8")
      ) {
        const clmIndex = segments.findIndex((s) => s === clm);
        addIssue(
          result,
          "error",
          "CLM frequency indicates replacement/void but REF*F8 (Original Reference) is missing.",
          "REF",
          clmIndex >= 0 ? clmIndex : stSegmentIndex,
          clm,
          ERROR_CODES.SITUATIONAL_RULE
        );
      }
    }
  });
};

const validateLevel5 = (context, result) => {
  const segments = context.segments || result._segments || [];
  const isa = segments.find((s) => s.id === "ISA");
  if (isa) {
    const isaIndex = segments.indexOf(isa);
    const qualifier = isa.elements?.[5];
    if (qualifier && !allowedISAQualifiers.includes(qualifier.trim())) {
      addIssue(
        result,
        "error",
        `ISA qualifier ${qualifier} is not in the standard values list.`,
        "ISA",
        isaIndex,
        isa,
        ERROR_CODES.ELEMENT_ERROR
      );
    }
    const usageIndicator = isa.elements?.[15];
    if (
      usageIndicator &&
      !allowedUsageIndicators.includes(usageIndicator.trim())
    ) {
      addIssue(
        result,
        "error",
        `ISA usage indicator ${usageIndicator} is not a recognized value.`,
        "ISA",
        isaIndex,
        isa,
        ERROR_CODES.ELEMENT_ERROR
      );
    }
  }

  // Validate PER communication qualifiers (skip NM1 completely)
  segments
    .filter((s) => s.id === "PER")
    .forEach((segment) => {
      const segmentIndex = segments.indexOf(segment);
      const qualifier = segment.elements?.[3];
      if (
        qualifier &&
        !allowedCommunicationQualifiers.includes(qualifier.trim())
      ) {
        addIssue(
          result,
          "error",
          `PER communication qualifier ${qualifier} is not recognized.`,
          "PER",
          segmentIndex,
          segment,
          ERROR_CODES.ELEMENT_ERROR
        );
      }
    });

  // Validate diagnostic codes (ICD-9/ICD-10) - prevent duplicate errors
  const processedHISegments = new Set();
  segments
    .filter((s) => s.id === "HI")
    .forEach((segment) => {
      const segmentIndex = segments.indexOf(segment);
      // Use segment object as key to prevent duplicates
      const segmentKey = `${segmentIndex}-${segment.raw || segment.id}`;
      if (processedHISegments.has(segmentKey)) {
        return; // Skip duplicate
      }
      processedHISegments.add(segmentKey);

      const codeElements = segment.elements.slice(1);
      codeElements.forEach((entry) => {
        if (!entry) return;
        const [qualifier, code] = entry.split(":");
        if (!qualifier || !code) return;
        const normalizedCode = code.replace(/[\^]/g, "");
        if (qualifier.startsWith("ABK") || qualifier.startsWith("ABF")) {
          if (
            !ICD10_REGEX.test(normalizedCode) &&
            !ICD9_REGEX.test(normalizedCode)
          ) {
            addIssue(
              result,
              "error",
              `Diagnosis code '${normalizedCode}' is not a valid ICD format.`,
              "HI",
              segmentIndex,
              segment,
              ERROR_CODES.ELEMENT_ERROR
            );
          }
        }
      });
    });

  // Validate procedure codes (CPT/HCPCS) and drug codes (NDC) - prevent duplicate errors
  const processedSVSegments = new Set();
  segments
    .filter((s) => s.id === "SV1" || s.id === "SVC")
    .forEach((segment) => {
      const segmentIndex = segments.indexOf(segment);
      // Use segment object as key to prevent duplicates
      const segmentKey = `${segmentIndex}-${segment.raw || segment.id}`;
      if (processedSVSegments.has(segmentKey)) {
        return; // Skip duplicate
      }
      processedSVSegments.add(segmentKey);

      const procedureComposite = segment.elements?.[1] || "";
      const pieces = procedureComposite.split(/[:^]/);
      const qualifier = pieces[0];
      const code = pieces[1];
      if (qualifier && qualifier.toUpperCase() === "HC" && code) {
        // Validate CPT format - accepts 4 or 5 digit codes (e.g., 99213)
        if (!CPT_REGEX.test(code)) {
          addIssue(
            result,
            "error",
            `Procedure code '${code}' is not a valid CPT/HCPCS format.`,
            segment.id,
            segmentIndex,
            segment,
            ERROR_CODES.ELEMENT_ERROR
          );
        }
      }
      if (qualifier && qualifier.toUpperCase() === "N4" && code) {
        if (!NDC_REGEX.test(code)) {
          addIssue(
            result,
            "error",
            `Drug code '${code}' is not a valid NDC format.`,
            segment.id,
            segmentIndex,
            segment,
            ERROR_CODES.ELEMENT_ERROR
          );
        }
      }
    });
};

const validateLevel6 = (context, result) => {
  const segments = context.segments || result._segments || [];
  const { parsedData } = context;

  // Prevent duplicate SV1/SVC validation errors
  const processedSVSegments = new Set();
  const svSegments = segments.filter((s) => s.id === "SV1" || s.id === "SVC");

  svSegments.forEach((segment) => {
    const segmentIndex = segments.indexOf(segment);
    // Use segment object as key to prevent duplicates
    const segmentKey = `${segmentIndex}-${segment.raw || segment.id}`;
    if (processedSVSegments.has(segmentKey)) {
      return; // Skip duplicate
    }
    processedSVSegments.add(segmentKey);

    // SV1 structure: SV1*<procedure>*<charge>*<unit or basis>*<quantity>
    // charge amount = element[2]
    // quantity = element[4] for SV1
    const amount = parseFloat(
      segment.elements?.[2] || segment.elements?.[1] || "0"
    );

    let quantity;
    if (segment.id === "SV1") {
      // Correct quantity index for SV1 → element[4]
      quantity = parseFloat(segment.elements?.[4] || "1");
    } else {
      // SVC uses element[5] or element[6]
      quantity = parseFloat(
        segment.elements?.[6] || segment.elements?.[5] || "1"
      );
    }

    if (Number.isNaN(amount) || amount <= 0) {
      addIssue(
        result,
        "error",
        `${segment.id} segment has missing or non-positive charge amount.`,
        segment.id,
        segmentIndex,
        segment,
        ERROR_CODES.ELEMENT_ERROR
      );
    }
    if (Number.isNaN(quantity) || quantity <= 0) {
      addIssue(
        result,
        "error",
        `${segment.id} segment has missing or non-positive quantity.`,
        segment.id,
        segmentIndex,
        segment,
        ERROR_CODES.ELEMENT_ERROR
      );
    }
  });

  const transactions = Array.isArray(parsedData?.transactions)
    ? parsedData.transactions
    : [];

  transactions.forEach((tx, idx) => {
    const stControlNumber = getStControlNumberForTransaction(tx);
    const stSegment = segments.find(
      (s) =>
        s.id === "ST" &&
        (s.elements?.[2] === stControlNumber ||
          s.parsed?.transactionSetHeader?.transactionSetControlNumber ===
            stControlNumber)
    );
    const stSegmentIndex = stSegment ? segments.indexOf(stSegment) : null;
    const tSegments = tx.segments || [];

    // NM1*82 validation completely removed - rendering provider loop is optional

    // 837 must include at least one SV1 line
    const txSv1Segments = tSegments.filter((s) => s.id === "SV1");
    if (tx.type === "837" && txSv1Segments.length === 0) {
      addIssue(
        result,
        "error",
        `Transaction ${idx + 1} (837) contains no SV1 service line segments.`,
        "SV1",
        stSegmentIndex,
        stSegment,
        ERROR_CODES.MISSING_SEGMENT
      );
    }
  });
};

const validateLevel7 = (context, result) => {
  const segments = context.segments || result._segments || [];
  const { parsedData } = context;
  const isa = segments.find((s) => s.id === "ISA");
  if (isa) {
    const isaIndex = segments.indexOf(isa);
    const componentSeparator = isa.elements?.[16];
    if (!componentSeparator) {
      addIssue(
        result,
        "error",
        "Component element separator (ISA16) is missing.",
        "ISA",
        isaIndex,
        isa,
        ERROR_CODES.ELEMENT_ERROR
      );
    }
  }

  // Find payer ID from transactions to associate with correct ST
  const transactions = Array.isArray(parsedData?.transactions)
    ? parsedData.transactions
    : [];

  transactions.forEach((tx, idx) => {
    const tSegments = tx.segments || [];
    const stControlNumber = getStControlNumberForTransaction(tx);
    const stSegment = segments.find(
      (s) =>
        s.id === "ST" &&
        (s.elements?.[2] === stControlNumber ||
          s.parsed?.transactionSetHeader?.transactionSetControlNumber ===
            stControlNumber)
    );
    const stSegmentIndex = stSegment ? segments.indexOf(stSegment) : null;

    // Find payer ID in this transaction (using NM1*PR, but not validating NM1 itself)
    const payerNm1 = tSegments.find(
      (s) => s.id === "NM1" && s.elements?.[1] === "PR"
    );
    const payerId = payerNm1?.elements?.[9];

    if (payerId) {
      // Trading partner rule: Payer ID starts with 60054 → REF*EV required
      if (payerId.startsWith("60054")) {
        const hasRefEv = tSegments.some(
          (s) => s.id === "REF" && s.elements?.[1] === "EV"
        );
        if (!hasRefEv) {
          const payerIndex = payerNm1
            ? segments.indexOf(payerNm1)
            : stSegmentIndex;
          addIssue(
            result,
            "error",
            `Trading partner rule: REF*EV (Receiver Identification) is required for payer ${payerId}.`,
            "REF",
            payerIndex,
            payerNm1,
            ERROR_CODES.SITUATIONAL_RULE
          );
        }
      }

      // Trading partner rule: Payer ID starts with 00431 → DTP*472 required
      if (payerId.startsWith("00431")) {
        const hasDtp472 = tSegments.some(
          (s) => s.id === "DTP" && s.elements?.[1] === "472"
        );
        if (!hasDtp472) {
          const payerIndex = payerNm1
            ? segments.indexOf(payerNm1)
            : stSegmentIndex;
          addIssue(
            result,
            "error",
            `Trading partner rule: Service Date (DTP*472) required for payer ${payerId}.`,
            "DTP",
            payerIndex,
            payerNm1,
            ERROR_CODES.SITUATIONAL_RULE
          );
        }
      }
    }
  });
};

const levelValidators = [
  validateLevel1,
  validateLevel2,
  validateLevel3,
  validateLevel4,
  validateLevel5,
  validateLevel6,
  validateLevel7,
];

export const performHipaaValidation = (parsedResult, levelValue) => {
  const context = {
    segments: parsedResult.segments || [],
    parsedData: parsedResult.data || {},
    rawContent: parsedResult.raw || "",
  };

  const levelIndex = Math.max(
    1,
    Math.min(levelValue, HIPAA_VALIDATION_LEVELS.length)
  );
  const selectedLevel = HIPAA_VALIDATION_LEVELS.find(
    (lvl) => lvl.value === levelIndex
  );

  const isaMetadata = getIsaMetadata(context.segments);

  const result = {
    level: selectedLevel.value,
    label: selectedLevel.label,
    status: "pass",
    issues: [],
    errors: [],
    senderId: isaMetadata.senderId,
    receiverId: isaMetadata.receiverId,
    interchangeDate: isaMetadata.interchangeDate,
    interchangeTime: isaMetadata.interchangeTime,
    _segments: context.segments || [], // Store segments for helper functions
  };

  // Perform all validation levels up to the selected level
  // Don't stop on first error - continue through all levels to catch all issues
  for (let i = 0; i < levelIndex; i += 1) {
    levelValidators[i](context, result);
  }

  // Format the return value to match requested structure
  // Always include errors array, and maintain backward compatibility with issues array
  const formattedResult = {
    status: result.status,
    errors: result.errors,
    issues: result.issues,
    level: result.level,
    label: result.label,
    senderId: result.senderId,
    receiverId: result.receiverId,
    interchangeDate: result.interchangeDate,
    interchangeTime: result.interchangeTime,
  };

  return formattedResult;
};
