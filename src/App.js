import React, { useState } from "react";
import "./App.css";
import FileUpload from "./components/FileUpload";
import EDIViewer from "./components/EDIViewer";
import ParsedOutput from "./components/ParsedOutput";
import { EDIParser } from "./utils/ediParser";
import { HIPAA_VALIDATION_LEVELS } from "./utils/hipaaValidator";

function App() {
  const [fileContent, setFileContent] = useState("");
  const [parsedData, setParsedData] = useState(null);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [validationLevel, setValidationLevel] = useState(
    HIPAA_VALIDATION_LEVELS[0].value
  );

  const handleFileUpload = (file) => {
    setLoading(true);
    setError(null);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target.result;
      console.log("this is the content", content);
      setFileContent(content);

      // Parse the EDI file
      try {
        const parser = new EDIParser(content);
        const result = parser.parse();
        console.log("This is the parsed result.", result);

        if (result.success) {
          setParsedData(result);
        } else {
          setError(result.error || "Failed to parse EDI file");
        }
      } catch (err) {
        setError(err.message || "An error occurred while parsing the file");
      } finally {
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setError("Failed to read file");
      setLoading(false);
    };

    reader.readAsText(file);
  };

  const handleClear = () => {
    setFileContent("");
    setParsedData(null);
    setFileName("");
    setError(null);
    setValidationLevel(HIPAA_VALIDATION_LEVELS[0].value);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Healthcare EDI Parser</h1>
        <p>Upload and parse healthcare EDI files (X12 format)</p>
      </header>

      {!fileContent && (
        <div className="upload-section">
          <FileUpload onFileUpload={handleFileUpload} loading={loading} />
        </div>
      )}

      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {fileContent && (
        <div className="main-content">
          <div className="left-panel">
            <div className="panel-header">
              <h2>EDI File</h2>
              <div className="file-info">
                <span className="file-name">{fileName}</span>
                <button className="clear-btn" onClick={handleClear}>
                  Clear
                </button>
              </div>
            </div>
            <EDIViewer content={fileContent} />
          </div>

          <div className="right-panel">
            <div className="panel-header">
              <h2>Parsed Output</h2>
              {parsedData && (
                <div className="summary-badge">
                  <span className="summary-counts">
                    {parsedData.summary.totalSegments} segments •{" "}
                    {parsedData.summary.totalTransactions} transactions
                  </span>
                  <div className="validation-level-control">
                    <label htmlFor="validation-level">HIPAA Level</label>
                    <select
                      id="validation-level"
                      className="validation-select"
                      value={validationLevel}
                      onChange={(e) =>
                        setValidationLevel(Number(e.target.value))
                      }
                    >
                      {HIPAA_VALIDATION_LEVELS.map((level) => (
                        <option key={level.value} value={level.value}>
                          {level.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
            {loading ? (
              <div className="loading">
                <div className="spinner"></div>
                <p>Parsing EDI file...</p>
              </div>
            ) : parsedData ? (
              <ParsedOutput
                data={parsedData}
                validationLevel={validationLevel}
              />
            ) : (
              <div className="no-data">
                <p>No parsed data available</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
