import React, { useState, useMemo } from "react";
import "./ParsedOutput.css";
import {
  getElementDescription,
  isDateElement,
  isTimeElement,
} from "../utils/elementDescriptions";
import { formatEdiDate } from "../utils/formatEdiDate";
import { formatEdiTime } from "../utils/formatEdiTime";
import { getLoopId, getLoopName } from "../utils/loopMapping";
import {
  HIPAA_VALIDATION_LEVELS,
  performHipaaValidation,
} from "../utils/hipaaValidator";

const statusIconMap = {
  pass: "✅",
  warning: "⚠️",
  fail: "❌",
};

const statusTextMap = {
  pass: "Passed",
  warning: "Warnings",
  fail: "Failed",
};

const severityIconMap = {
  error: "❌",
  warning: "⚠️",
};

const ParsedOutput = ({ data, validationLevel }) => {
  const [expandedSections, setExpandedSections] = useState({
    summary: true,
    validation: true,
    ISA: false,
    IEA: false,
  });

  const [expandedMainSections, setExpandedMainSections] = useState({});

  const [expandedLoops, setExpandedLoops] = useState({});
  const [expandedSegments, setExpandedSegments] = useState({});

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const toggleMainSection = (sectionKey) => {
    setExpandedMainSections((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  const toggleLoop = (loopKey) => {
    setExpandedLoops((prev) => ({
      ...prev,
      [loopKey]: !prev[loopKey],
    }));
  };

  const toggleSegment = (segmentKey) => {
    setExpandedSegments((prev) => ({
      ...prev,
      [segmentKey]: !prev[segmentKey],
    }));
  };

  // Identify loops in transaction segments
  const identifyLoops = (segments) => {
    const loopStarters = [
      "NM1",
      "N1",
      "PRV",
      "SBR",
      "PAT",
      "CLM",
      "CLP",
      "LX",
      "HI",
      "SV1",
      "SV2",
      "HL",
      "AK1",
      "AK2",
      "AK3",
      "AK4",
      "AK5",
      "AK9",
      "IK3",
      "IK4",
      "IK5",
    ];
    const loops = [];
    let currentLoop = null;
    let loopIndex = 0;
    const previousLoops = [];

    segments.forEach((segment, idx) => {
      if (loopStarters.includes(segment.id)) {
        if (currentLoop) {
          loops.push(currentLoop);
          previousLoops.push(currentLoop);
        }
        loopIndex++;
        const loopId = getLoopId(segment, loopIndex, previousLoops);
        const loopName = getLoopName(loopId, segment);

        currentLoop = {
          id: segment.id,
          loopId: loopId,
          index: loopIndex,
          name: loopName,
          segments: [segment],
          startIndex: idx,
        };
      } else if (currentLoop) {
        if (segment.id === "ST" || segment.id === "SE") {
          loops.push(currentLoop);
          previousLoops.push(currentLoop);
          currentLoop = null;
        } else {
          currentLoop.segments.push(segment);
        }
      }
    });

    if (currentLoop) {
      loops.push(currentLoop);
    }

    return loops;
  };

  const selectedValidationLevel =
    HIPAA_VALIDATION_LEVELS.find((lvl) => lvl.value === validationLevel) ||
    HIPAA_VALIDATION_LEVELS[0];

  const validationReport = useMemo(
    () => performHipaaValidation(data, selectedValidationLevel.value),
    [data, selectedValidationLevel.value]
  );

  // Format segment elements with descriptions
  const renderSegmentElements = (segment) => {
    if (!segment.elements || segment.elements.length === 0) {
      return <div className="segment-elements">No elements available</div>;
    }

    const elements = segment.elements.slice(1); // Skip segment ID

    return (
      <div className="segment-detail-container">
        <div className="segment-raw-display">
          <div className="segment-raw-label">Raw Segment:</div>
          <code className="segment-raw-code">{segment.raw}</code>
        </div>
        <div className="segment-elements-breakdown">
          <div className="elements-header">Element Breakdown:</div>
          {elements.map((element, idx) => {
            const position = idx + 1;
            let description = getElementDescription(segment.id, position);
            let value = element || "";

            if (segment.id === "PER") {
              const qualifierMap = {
                TE: "Telephone",
                FX: "Fax",
                EM: "Email",
                CP: "Cell Phone",
                UR: "URL",
                EX: "Extension",
              };
              if ([4, 6, 8].includes(position)) {
                const qualifier = elements[position - 1] || "";
                const qualifierLabel =
                  qualifierMap[qualifier] || "Communication";
                description = `${qualifierLabel} Number`;
              } else if ([3, 5, 7].includes(position)) {
                description = "Communication Qualifier";
              } else if (position === 1) {
                description = "Contact Function Code";
              } else if (position === 2) {
                description = "Contact Name";
              }
            }

            if (
              value &&
              (segment.id === "DTP" || segment.id === "DTM") &&
              position === 3
            ) {
              const formatQualifier = elements[1] || "";
              if (
                formatQualifier &&
                (formatQualifier.startsWith("D") ||
                  formatQualifier.startsWith("RD"))
              ) {
                const formattedDate = formatEdiDate(value);
                value = formattedDate ? `${value} (${formattedDate})` : value;
              } else if (formatQualifier && formatQualifier.startsWith("T")) {
                const formattedTime = formatEdiTime(value);
                value = formattedTime ? `${value} (${formattedTime})` : value;
              } else if (value.length === 6 || value.length === 8) {
                const formattedDate = formatEdiDate(value);
                value = formattedDate ? `${value} (${formattedDate})` : value;
              } else if (value.length === 4 || value.length === 6) {
                const formattedTime = formatEdiTime(value);
                value = formattedTime ? `${value} (${formattedTime})` : value;
              }
            } else if (value && isDateElement(segment.id, position)) {
              const formattedDate = formatEdiDate(value);
              value = formattedDate ? `${value} (${formattedDate})` : value;
            } else if (value && isTimeElement(segment.id, position)) {
              const formattedTime = formatEdiTime(value);
              value = formattedTime ? `${value} (${formattedTime})` : value;
            }

            if (!description || description.startsWith("Segment")) {
              description = `${segment.id} Element ${position}`;
            }

            return (
              <div key={idx} className="element-row">
                <div className="element-label">{description}</div>
                <div className="element-value">
                  {value || <span className="empty-value">(empty)</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Render a single segment accordion
  const renderSegmentAccordion = (segment, segmentKey) => {
    const isExpanded = expandedSegments[segmentKey] || false;

    return (
      <div key={segmentKey} className="segment-accordion sub-accordion">
        <div
          className="accordion-header"
          onClick={() => toggleSegment(segmentKey)}
        >
          <span className="accordion-title">
            <span className="accordion-icon">{isExpanded ? "▼" : "▶"}</span>
            {segment.id} - {segment.parsed?.description || segment.id}
          </span>
        </div>
        {isExpanded && (
          <div className="accordion-content">
            {renderSegmentElements(segment)}
          </div>
        )}
      </div>
    );
  };

  // Render loop accordion
  const renderLoopAccordion = (loop, transactionIndex) => {
    const loopKey = `loop-${transactionIndex}-${loop.index}`;
    const isExpanded = expandedLoops[loopKey] || false;

    return (
      <div key={loopKey} className="loop-accordion sub-accordion">
        <div
          className="accordion-header loop-header"
          onClick={() => toggleLoop(loopKey)}
        >
          <span className="accordion-title">
            <span className="accordion-icon">{isExpanded ? "▼" : "▶"}</span>
            <span className="loop-title">{loop.name}</span>
          </span>
          <span className="loop-number">Loop: {loop.loopId}</span>
        </div>
        {isExpanded && (
          <div className="accordion-content">
            {loop.segments.map((segment, segIdx) => {
              const segmentKey = `${loopKey}-seg-${segIdx}`;
              return renderSegmentAccordion(segment, segmentKey);
            })}
          </div>
        )}
      </div>
    );
  };

  // Render main segment accordion (ISA, GS, ST, SE, GE, IEA)
  const renderMainSegmentAccordion = (segmentId, title) => {
    const segment = data.segments.find((s) => s.id === segmentId);
    if (!segment) return null;

    const isExpanded = expandedSections[segmentId] || false;

    return (
      <div className="output-section">
        <div
          className="section-header main-accordion-header"
          onClick={() => toggleSection(segmentId)}
        >
          <h3>
            <span className="section-icon">{isExpanded ? "▼" : "▶"}</span>
            {title}
          </h3>
        </div>
        {isExpanded && (
          <div className="section-content">
            {renderSegmentElements(segment)}
          </div>
        )}
      </div>
    );
  };

  // Render ST accordion with transaction data and loops
  const renderSTAccordion = () => {
    const stSegments = data.segments.filter((s) => s.id === "ST");
    if (stSegments.length === 0) return null;

    return stSegments.map((stSegment, transIndex) => {
      const stKey = `ST-${transIndex}`;

      const stIndex = data.segments.findIndex(
        (s) => s.index === stSegment.index
      );
      const seSegment = data.segments.find(
        (s, idx) => s.id === "SE" && idx > stIndex
      );
      const seIndex = seSegment
        ? data.segments.findIndex((s) => s.index === seSegment.index)
        : data.segments.length;

      const transactionSegments = data.segments.slice(stIndex + 1, seIndex);
      const loops = identifyLoops(transactionSegments);

      const loopsByFirstSegment = new Map();
      const loopSegmentIndices = new Set();
      loops.forEach((loop) => {
        const firstSegment = loop.segments[0];
        if (firstSegment) {
          loopsByFirstSegment.set(firstSegment.index, loop);
        }
        loop.segments.forEach((seg) => loopSegmentIndices.add(seg.index));
      });

      const processedLoops = new Set();
      const orderedItems = [];
      transactionSegments.forEach((segment) => {
        const loop = loopsByFirstSegment.get(segment.index);
        if (loop && !processedLoops.has(loop.index)) {
          orderedItems.push({ type: "loop", data: loop });
          processedLoops.add(loop.index);
        } else if (!loopSegmentIndices.has(segment.index)) {
          orderedItems.push({ type: "segment", data: segment });
        }
      });

      const isExpanded = expandedMainSections[stKey] || false;

      return (
        <div key={stKey} className="output-section">
          <div
            className="section-header main-accordion-header"
            onClick={() => toggleMainSection(stKey)}
          >
            <h3>
              <span className="section-icon">{isExpanded ? "▼" : "▶"}</span>
              ST - Transaction Set Header{" "}
              {transIndex > 0 ? `(${transIndex + 1})` : ""}
            </h3>
          </div>
          {isExpanded && (
            <div className="section-content">
              <div className="transaction-st-segment">
                <h4 className="subsection-title">ST Segment Details</h4>
                {renderSegmentElements(stSegment)}
              </div>

              {orderedItems.map((item, itemIndex) => {
                if (item.type === "loop") {
                  return (
                    <div key={`loop-${stKey}-${item.data.index}-${itemIndex}`}>
                      {renderLoopAccordion(item.data, transIndex)}
                    </div>
                  );
                }
                const segmentKey = `ST-${transIndex}-seg-${item.data.index}-${itemIndex}`;
                return (
                  <div key={segmentKey}>
                    {renderSegmentAccordion(item.data, segmentKey)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    });
  };

  // Render GS accordion (one for each functional group)
  const renderGSAccordion = () => {
    const gsSegments = data.segments.filter((s) => s.id === "GS");
    if (gsSegments.length === 0) return null;

    return gsSegments.map((gsSegment, groupIndex) => {
      const gsKey = `GS-${groupIndex}`;
      const isExpanded = expandedMainSections[gsKey] || false;

      return (
        <div key={gsKey} className="output-section">
          <div
            className="section-header main-accordion-header"
            onClick={() => toggleMainSection(gsKey)}
          >
            <h3>
              <span className="section-icon">{isExpanded ? "▼" : "▶"}</span>
              GS - Functional Group Header{" "}
              {groupIndex > 0 ? `(${groupIndex + 1})` : ""}
            </h3>
          </div>
          {isExpanded && (
            <div className="section-content">
              {renderSegmentElements(gsSegment)}
            </div>
          )}
        </div>
      );
    });
  };

  // Render GE accordion (one for each functional group)
  const renderGEAccordion = () => {
    const geSegments = data.segments.filter((s) => s.id === "GE");
    if (geSegments.length === 0) return null;

    return geSegments.map((geSegment, groupIndex) => {
      const geKey = `GE-${groupIndex}`;
      const isExpanded = expandedMainSections[geKey] || false;

      return (
        <div key={geKey} className="output-section">
          <div
            className="section-header main-accordion-header"
            onClick={() => toggleMainSection(geKey)}
          >
            <h3>
              <span className="section-icon">{isExpanded ? "▼" : "▶"}</span>
              GE - Functional Group Trailer{" "}
              {groupIndex > 0 ? `(${groupIndex + 1})` : ""}
            </h3>
          </div>
          {isExpanded && (
            <div className="section-content">
              {renderSegmentElements(geSegment)}
            </div>
          )}
        </div>
      );
    });
  };

  // Render SE accordion (one for each transaction)
  const renderSEAccordion = () => {
    const seSegments = data.segments.filter((s) => s.id === "SE");
    if (seSegments.length === 0) return null;

    return seSegments.map((seSegment, transIndex) => {
      const seKey = `SE-${transIndex}`;
      const isExpanded = expandedMainSections[seKey] || false;

      return (
        <div key={seKey} className="output-section">
          <div
            className="section-header main-accordion-header"
            onClick={() => toggleMainSection(seKey)}
          >
            <h3>
              <span className="section-icon">{isExpanded ? "▼" : "▶"}</span>
              SE - Transaction Set Trailer{" "}
              {transIndex > 0 ? `(${transIndex + 1})` : ""}
            </h3>
          </div>
          {isExpanded && (
            <div className="section-content">
              {renderSegmentElements(seSegment)}
            </div>
          )}
        </div>
      );
    });
  };

  const renderValidationSection = () => (
    <div className="output-section">
      <div
        className="section-header"
        onClick={() => toggleSection("validation")}
      >
        <h3>
          <span className="section-icon">
            {expandedSections.validation ? "▼" : "▶"}
          </span>
          Validation Result
        </h3>
      </div>
      {expandedSections.validation && (
        <div className="section-content">
          <div className="validation-summary">
            <span className={`validation-status ${validationReport.status}`}>
              {statusIconMap[validationReport.status]}{" "}
              {statusTextMap[validationReport.status]}
            </span>
            <span className="validation-level-label">
              {validationReport.label}
            </span>
          </div>
          {validationReport.issues.length === 0 ? (
            <p className="validation-no-issues">
              All validations passed for the selected level.
            </p>
          ) : (
            <ul className="validation-issues">
              {validationReport.issues.map((issue, idx) => (
                <li key={idx} className={`validation-issue ${issue.severity}`}>
                  <span className="issue-severity">
                    {severityIconMap[issue.severity] || "ℹ️"}
                  </span>
                  <span>{issue.message}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="parsed-output">
      {/* Summary Section */}
      <div className="output-section">
        <div
          className="section-header"
          onClick={() => toggleSection("summary")}
        >
          <h3>
            <span className="section-icon">
              {expandedSections.summary ? "▼" : "▶"}
            </span>
            Summary
          </h3>
        </div>
        {expandedSections.summary && (
          <div className="section-content">
            <div className="summary-grid">
              <div className="summary-item">
                <span className="summary-label">Total Segments</span>
                <span className="summary-value">
                  {data.summary.totalSegments}
                </span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Total Transactions</span>
                <span className="summary-value">
                  {data.summary.totalTransactions}
                </span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Functional Groups</span>
                <span className="summary-value">
                  {data.summary.totalFunctionalGroups}
                </span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Transaction Types</span>
                <span className="summary-value">
                  {data.summary.transactionTypes.join(", ") || "N/A"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {renderValidationSection()}

      {/* ISA Accordion */}
      {renderMainSegmentAccordion("ISA", "ISA - Interchange Control Header")}

      {/* GS Accordions */}
      {renderGSAccordion()}

      {/* ST Accordions with transaction data and loops */}
      {renderSTAccordion()}

      {/* SE Accordions */}
      {renderSEAccordion()}

      {/* GE Accordions */}
      {renderGEAccordion()}

      {/* IEA Accordion */}
      {renderMainSegmentAccordion("IEA", "IEA - Interchange Control Trailer")}
    </div>
  );
};

export default ParsedOutput;
