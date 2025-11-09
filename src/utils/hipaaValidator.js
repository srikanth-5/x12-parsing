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
const CPT_REGEX = /^[A-Za-z]?\d{4}$/;
const NDC_REGEX = /^(\d{4}-\d{4}-\d{2}|\d{5}-\d{3}-\d{2}|\d{5}-\d{4}-\d)$/;

const addIssue = (result, severity, message) => {
  result.issues.push({ severity, message });
  if (severity === "error") {
    result.status = "fail";
  } else if (severity === "warning" && result.status === "pass") {
    result.status = "warning";
  }
};

const validateLevel1 = (context, result) => {
  const { segments, rawContent } = context;
  if (!segments || segments.length === 0) {
    addIssue(result, "error", "No segments found in EDI document.");
    return;
  }
  const first = segments[0]?.id;
  const last = segments[segments.length - 1]?.id;
  if (first !== "ISA") {
    addIssue(
      result,
      "error",
      "ISA segment missing or not first segment in file."
    );
  }
  if (last !== "IEA") {
    addIssue(
      result,
      "error",
      "IEA segment missing or not last segment in file."
    );
  }
  segments.forEach((segment, index) => {
    if (!segment.id) {
      addIssue(
        result,
        "error",
        `Segment at position ${index + 1} missing segment ID.`
      );
    }
    if (!segment.raw || !segment.raw.includes("*")) {
      addIssue(
        result,
        "error",
        `Segment ${segment.id} at position ${
          index + 1
        } appears malformed or missing element separators.`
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
  const { segments, parsedData } = context;
  const required = ["ISA", "GS", "ST", "SE", "GE", "IEA"];
  required.forEach((id) => {
    if (!segments.some((s) => s.id === id)) {
      addIssue(result, "error", `${id} segment is required but was not found.`);
    }
  });

  const transactions = Array.isArray(parsedData?.transactions)
    ? parsedData.transactions
    : [];

  transactions.forEach((tx, idx) => {
    const transactionSegments = tx.segments || [];
    const ensureSegment = (id, predicate, message) => {
      if (
        !transactionSegments.some(
          (seg) => seg.id === id && (!predicate || predicate(seg))
        )
      ) {
        addIssue(
          result,
          "error",
          `Transaction ${idx + 1} (${tx.type}) missing required ${message}.`
        );
      }
    };

    if (tx.type === "837") {
      ensureSegment(
        "NM1",
        (seg) => seg.elements?.[1] === "41",
        "Submitter NM1 (41) loop"
      );
      ensureSegment(
        "NM1",
        (seg) => seg.elements?.[1] === "40",
        "Receiver NM1 (40) loop"
      );
      ensureSegment("CLM", null, "CLM claim segment");
      ensureSegment(
        "NM1",
        (seg) => seg.elements?.[1] === "85",
        "Billing Provider NM1 (85) loop"
      );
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
  const { segments, parsedData } = context;
  const stCount = segments.filter((s) => s.id === "ST").length;
  const seCount = segments.filter((s) => s.id === "SE").length;
  if (stCount !== seCount) {
    addIssue(
      result,
      "error",
      `ST/SE count mismatch detected (ST: ${stCount}, SE: ${seCount}).`
    );
  }
  const gsCount = segments.filter((s) => s.id === "GS").length;
  const geCount = segments.filter((s) => s.id === "GE").length;
  if (gsCount !== geCount) {
    addIssue(
      result,
      "error",
      `GS/GE count mismatch detected (GS: ${gsCount}, GE: ${geCount}).`
    );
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
    if (tx.type === "837") {
      const clm = tSegments.find((seg) => seg.id === "CLM");
      const sv1Totals = tSegments
        .filter((seg) => seg.id === "SV1")
        .reduce((sum, seg) => sum + toNumber(seg.elements?.[2]), 0);
      if (clm) {
        const clmAmount = toNumber(clm.elements?.[2]);
        if (Math.abs(clmAmount - sv1Totals) > 1) {
          addIssue(
            result,
            "warning",
            `Transaction ${idx + 1} (837) claim amount (${clmAmount.toFixed(
              2
            )}) does not match summed SV1 amounts (${sv1Totals.toFixed(2)}).`
          );
        }
      }
    }

    if (tx.type === "835") {
      const clpSegments = tSegments.filter((seg) => seg.id === "CLP");
      const svcSegments = tSegments.filter((seg) => seg.id === "SVC");
      clpSegments.forEach((clp, clpIndex) => {
        const claimCharge = toNumber(clp.elements?.[3]);
        const claimPayment = toNumber(clp.elements?.[4]);
        if (claimPayment > claimCharge) {
          addIssue(
            result,
            "warning",
            `Transaction ${
              idx + 1
            } (835) claim payment exceeds claim charge for CLP #${
              clpIndex + 1
            }.`
          );
        }
      });
      const svcPaidTotal = svcSegments.reduce(
        (sum, seg) => sum + toNumber(seg.elements?.[3]),
        0
      );
      const clpPaidTotal = clpSegments.reduce(
        (sum, seg) => sum + toNumber(seg.elements?.[4]),
        0
      );
      if (Math.abs(svcPaidTotal - clpPaidTotal) > 1) {
        addIssue(
          result,
          "warning",
          `Transaction ${
            idx + 1
          } (835) sum of SVC payments (${svcPaidTotal.toFixed(
            2
          )}) does not equal CLP total paid (${clpPaidTotal.toFixed(2)}).`
        );
      }
    }
  });
};

const validateLevel4 = (context, result) => {
  const { parsedData, segments } = context;
  const transactions = Array.isArray(parsedData?.transactions)
    ? parsedData.transactions
    : [];

  transactions.forEach((tx) => {
    if (tx.type === "837" && !segments.some((s) => s.id === "BHT")) {
      addIssue(
        result,
        "warning",
        "BHT segment recommended for 837 transactions but not found."
      );
    }
    if (tx.type === "835" && !segments.some((s) => s.id === "BPR")) {
      addIssue(
        result,
        "warning",
        "BPR segment expected for 835 transactions but not found."
      );
    }
    const hasEbOrEq = segments.some((s) => s.id === "EB" || s.id === "EQ");
    if (tx.type === "270" && !hasEbOrEq) {
      addIssue(
        result,
        "warning",
        "270 inquiry is missing EB/EQ benefit information segments."
      );
    }

    const tSegments = tx.segments || [];
    // Conditional rule: if PAT segment indicates dependent (PAT01 != "18"), ensure NM1*QC present
    const pat = tSegments.find((seg) => seg.id === "PAT");
    if (pat && pat.elements?.[1] && pat.elements[1] !== "18") {
      const hasPatientNm1 = tSegments.some(
        (seg) => seg.id === "NM1" && seg.elements?.[1] === "QC"
      );
      if (!hasPatientNm1) {
        addIssue(
          result,
          "warning",
          "Dependent indicated by PAT segment but NM1*QC (patient) loop is missing."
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
        addIssue(
          result,
          "warning",
          "CLM frequency indicates replacement/void but REF*F8 (Original Reference) is missing."
        );
      }
    }
  });
};

const validateLevel5 = (context, result) => {
  const { segments } = context;
  const isa = segments.find((s) => s.id === "ISA");
  if (isa) {
    const qualifier = isa.elements?.[5];
    if (qualifier && !allowedISAQualifiers.includes(qualifier.trim())) {
      addIssue(
        result,
        "warning",
        `ISA qualifier ${qualifier} is not in the standard values list.`
      );
    }
    const usageIndicator = isa.elements?.[15];
    if (
      usageIndicator &&
      !allowedUsageIndicators.includes(usageIndicator.trim())
    ) {
      addIssue(
        result,
        "warning",
        `ISA usage indicator ${usageIndicator} is not a recognized value.`
      );
    }
  }
  segments
    .filter((s) => s.id === "PER")
    .forEach((segment, idx) => {
      const qualifier = segment.elements?.[3];
      if (
        qualifier &&
        !allowedCommunicationQualifiers.includes(qualifier.trim())
      ) {
        addIssue(
          result,
          "warning",
          `PER communication qualifier ${qualifier} in segment ${
            idx + 1
          } is not recognized.`
        );
      }
    });

  // Validate diagnostic and procedure codes
  segments
    .filter((s) => s.id === "HI")
    .forEach((segment, idx) => {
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
              "warning",
              `Diagnosis code '${normalizedCode}' in HI segment ${
                idx + 1
              } is not a valid ICD format.`
            );
          }
        }
      });
    });

  segments
    .filter((s) => s.id === "SV1" || s.id === "SVC")
    .forEach((segment, idx) => {
      const procedureComposite = segment.elements?.[1] || "";
      const pieces = procedureComposite.split(/[:^]/);
      const qualifier = pieces[0];
      const code = pieces[1];
      if (qualifier && qualifier.toUpperCase() === "HC" && code) {
        if (!CPT_REGEX.test(code)) {
          addIssue(
            result,
            "warning",
            `Procedure code '${code}' in ${segment.id} segment ${
              idx + 1
            } is not a valid CPT/HCPCS format.`
          );
        }
      }
      if (qualifier && qualifier.toUpperCase() === "N4" && code) {
        if (!NDC_REGEX.test(code)) {
          addIssue(
            result,
            "warning",
            `Drug code '${code}' in ${segment.id} segment ${
              idx + 1
            } is not a valid NDC format.`
          );
        }
      }
    });
};

const validateLevel6 = (context, result) => {
  const { segments, parsedData } = context;
  const svSegments = segments.filter((s) => s.id === "SV1" || s.id === "SVC");
  svSegments.forEach((segment) => {
    const amount = parseFloat(
      segment.elements?.[2] || segment.elements?.[1] || "0"
    );
    const quantity = parseFloat(
      segment.elements?.[6] || segment.elements?.[5] || "0"
    );
    if (Number.isNaN(amount) || amount <= 0) {
      addIssue(
        result,
        "warning",
        `${segment.id} segment has missing or non-positive charge amount.`
      );
    }
    if (Number.isNaN(quantity) || quantity <= 0) {
      addIssue(
        result,
        "warning",
        `${segment.id} segment has missing or non-positive quantity.`
      );
    }
  });

  const transactions = Array.isArray(parsedData?.transactions)
    ? parsedData.transactions
    : [];

  transactions.forEach((tx, idx) => {
    const hasServiceLoop = (code) =>
      (tx.segments || []).some(
        (seg) => seg.id === "NM1" && seg.elements?.[1] === code
      );

    if (tx.type === "837" && !hasServiceLoop("82")) {
      addIssue(
        result,
        "warning",
        `Transaction ${
          idx + 1
        } (837) is missing rendering provider loop NM1*82.`
      );
    }
    if (tx.type === "837" && !svSegments.length) {
      addIssue(
        result,
        "warning",
        `Transaction ${idx + 1} (837) contains no SV1 service line segments.`
      );
    }
  });
};

const validateLevel7 = (context, result) => {
  const { segments } = context;
  const isa = segments.find((s) => s.id === "ISA");
  if (isa) {
    const componentSeparator = isa.elements?.[16];
    if (!componentSeparator) {
      addIssue(
        result,
        "warning",
        "Component element separator (ISA16) is missing."
      );
    }
  }

  const payerId = segments.find(
    (s) => s.id === "NM1" && s.elements?.[1] === "PR"
  )?.elements?.[9];
  if (payerId) {
    if (payerId.startsWith("60054")) {
      const hasRefEv = segments.some(
        (s) => s.id === "REF" && s.elements?.[1] === "EV"
      );
      if (!hasRefEv) {
        addIssue(
          result,
          "warning",
          "Trading partner rule: REF*EV (Receiver Identification) is required for this payer."
        );
      }
    }
    if (payerId.startsWith("00431")) {
      const hasDtp472 = segments.some(
        (s) => s.id === "DTP" && s.elements?.[1] === "472"
      );
      if (!hasDtp472) {
        addIssue(
          result,
          "warning",
          "Trading partner rule: Service Date (DTP*472) required for payer 00431."
        );
      }
    }
  }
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

  const result = {
    level: selectedLevel.value,
    label: selectedLevel.label,
    status: "pass",
    issues: [],
  };

  for (let i = 0; i < levelIndex; i += 1) {
    levelValidators[i](context, result);
    if (result.status === "fail") {
      break;
    }
  }

  return result;
};
