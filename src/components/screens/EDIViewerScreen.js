import React, { useState } from "react";
import { EDIParser } from "../../utils/ediParser";
import FileUpload from "../FileUpload";
import EDIViewer from "../EDIViewer";
import ParsedOutput from "../ParsedOutput";

const EDIViewerScreen = ({ validationLevel = 5 }) => {
  const [fileContent, setFileContent] = useState("");
  const [parsedData, setParsedData] = useState(null);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileUpload = (file) => {
    setLoading(true);
    setError(null);
    setFileName(file.name);
    setFileContent("");
    setParsedData(null);

    const reader = new FileReader();

    reader.onload = (e) => {
      const content = e.target.result;
      setFileContent(content);

      try {
        const parser = new EDIParser(content);
        const result = parser.parse();

        if (result.success) {
          setParsedData(result);
          setError(null);
        } else {
          setError("Failed to parse EDI file. Please check the file format.");
          setParsedData(null);
        }
      } catch (err) {
        console.error("Parsing error:", err);
        setError(`Error parsing file: ${err.message}`);
        setParsedData(null);
      } finally {
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setLoading(false);
      setError("Failed to read file.");
    };

    reader.readAsText(file);
  };

  return (
    <div className="h-full">
      {/* File Upload Section */}
      {!fileContent && (
        <div className="mb-4">
          <FileUpload onFileUpload={handleFileUpload} loading={loading} />
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="text-sm text-red-800">{error}</div>
        </div>
      )}

      {/* Split View Layout */}
      {fileContent && (
        <div className="flex gap-4 h-[calc(100vh-250px)]">
          {/* Left Panel - Raw EDI Viewer (30%) */}
          <div className="w-[30%] bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Raw X12 File
              </h3>
              <button
                onClick={() => {
                  setFileContent("");
                  setParsedData(null);
                  setFileName("");
                  setError(null);
                }}
                className="text-xs text-slate-600 hover:text-slate-900"
              >
                Upload New File
              </button>
            </div>
            <div className="flex-1 overflow-auto">
              <EDIViewer content={fileContent} />
            </div>
          </div>

          {/* Right Panel - Parsed Output (70%) */}
          <div className="w-[70%] bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-3 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900">
                Parsed Output
                {fileName && (
                  <span className="text-xs text-slate-600 ml-2 font-normal">
                    - {fileName}
                  </span>
                )}
              </h3>
            </div>
            <div className="flex-1 overflow-auto">
              {parsedData ? (
                <ParsedOutput
                  data={parsedData}
                  validationLevel={validationLevel}
                />
              ) : loading ? (
                <div className="text-center py-12 text-slate-500">
                  <div className="text-sm">Parsing file...</div>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <div className="text-sm">
                    {error || "No parsed data available"}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EDIViewerScreen;
