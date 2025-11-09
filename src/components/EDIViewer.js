import React, { useState } from "react";
import "./EDIViewer.css";

const EDIViewer = ({ content }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showLineNumbers, setShowLineNumbers] = useState(true);

  const filteredContent = searchTerm
    ? content
        .split(/(?<=~)/)
        .map((line) => line.trim())

        .filter((line) => line.toLowerCase().includes(searchTerm.toLowerCase()))
    : content.split(/(?<=~)/).map((line) => line.trim());

  return (
    <div className="edi-viewer">
      <div className="viewer-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search in file..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <label className="toggle-label">
          <input
            type="checkbox"
            checked={showLineNumbers}
            onChange={(e) => setShowLineNumbers(e.target.checked)}
          />
          <span>Line Numbers</span>
        </label>
      </div>
      <div className="viewer-content">
        <pre className="edi-content">
          {filteredContent.map((line, index) => (
            <div key={index} className="line">
              {showLineNumbers && (
                <span className="line-number">{index + 1}</span>
              )}
              <span className="line-content">
                {searchTerm
                  ? line
                      .split(new RegExp(`(${searchTerm})`, "gi"))
                      .map((part, i) =>
                        part.toLowerCase() === searchTerm.toLowerCase() ? (
                          <mark key={i}>{part}</mark>
                        ) : (
                          part
                        )
                      )
                  : line}
              </span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
};

export default EDIViewer;
