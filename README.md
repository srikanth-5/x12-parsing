# Healthcare EDI Parser

A beautiful and robust React web application for parsing and displaying healthcare EDI files in a readable, presentable format.

## Features

- **Comprehensive EDI Parsing**: Supports various healthcare EDI transaction types (837, 835, 834, 270/271, 276/277, 278, etc.)
- **Beautiful UI**: Modern, responsive design with gradient backgrounds and smooth animations
- **Split View Layout**:
  - Left panel (30%): Raw EDI file viewer with search and line numbers
  - Right panel (70%): Parsed, formatted output with expandable sections
- **Detailed Parsing**: Parses every element including:
  - Interchange control headers and trailers
  - Functional groups
  - Transaction sets
  - Individual segments with full element breakdown
- **Interactive Features**:
  - Drag and drop file upload
  - Search functionality in EDI file
  - Expandable/collapsible sections
  - Detailed segment view
  - Summary statistics

## Supported EDI Formats

- X12 format (most common healthcare EDI format)
- Files with extensions: .txt, .edi, .x12

## Supported Transaction Types

- **837**: Healthcare Claim
- **835**: Healthcare Claim Payment/Advice
- **834**: Benefit Enrollment and Maintenance
- **270**: Eligibility, Coverage or Benefit Inquiry
- **271**: Eligibility, Coverage or Benefit Response
- **276**: Health Care Claim Status Request
- **277**: Health Care Claim Status Notification
- **278**: Health Care Services Review
- **820**: Payment Order/Remittance Advice
- **997**: Functional Acknowledgment

## Installation

1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```

## Running the Application

Start the development server:

```bash
npm start
```

The application will open in your browser at `http://localhost:3000`

## Building for Production

To create a production build:

```bash
npm run build
```

The optimized build will be in the `build` folder.

## Usage

1. **Upload EDI File**:

   - Click the upload area or drag and drop your EDI file
   - Supported formats: .txt, .edi, .x12

2. **View Results**:

   - Left panel shows the raw EDI file content
   - Right panel shows parsed, formatted output
   - Use search to find specific content in the file
   - Expand sections to see detailed information

3. **Explore Parsed Data**:
   - Summary: Overview of segments, transactions, and types
   - Interchange Control: Sender, receiver, dates, and control numbers
   - Functional Groups: Group-level information
   - Transactions: Detailed transaction information with all segments
   - All Segments: Complete list of all segments with full details

## Project Structure

```
src/
├── App.js                 # Main application component
├── App.css                # Main application styles
├── index.js               # Application entry point
├── index.css              # Global styles
├── components/
│   ├── FileUpload.js      # File upload component
│   ├── FileUpload.css
│   ├── EDIViewer.js       # EDI file viewer component
│   ├── EDIViewer.css
│   ├── ParsedOutput.js    # Parsed output display component
│   └── ParsedOutput.css
└── utils/
    └── ediParser.js       # EDI parsing logic
```

## Technologies Used

- React 18.2.0
- CSS3 with modern features (gradients, animations, backdrop-filter)
- JavaScript ES6+

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Notes

- The parser automatically detects EDI separators from the ISA segment
- All segments are parsed with their descriptions and element breakdowns
- The application handles various EDI segment types commonly used in healthcare transactions

## License

This project is open source and available for use.
