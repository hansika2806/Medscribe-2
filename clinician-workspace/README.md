# MedScribe clinician workspace

This browser workspace provides physician sign-in, specialty-specific consultation intake, a timed preparation flow, structured clinical review, laboratory entry, and note export.

## Open the workspace

From the project root, run:

```powershell
python -m http.server 4174 --directory clinician-workspace
```

Then open `http://localhost:4174`. Microphone recording requires a supported browser and permission.

## Physician access

Choose a physician profile on the sign-in screen. The local access password is `medscribe123`.

## Clinical workflow

- Dr. Priya Sharma’s intake covers cough and sore throat, high fever and nausea, weakness and dizziness, and other concerns.
- Dr. Rahul Kumar’s intake covers chest pain or pressure, shortness of breath, dizziness or fainting, and other concerns.
- Dr. Anjali Patel’s intake covers diabetes, hyperthyroidism, hormone imbalance or possible PCOS, and other concerns.
- The note follows the selected concern and includes subjective and objective details, assessment, treatment and medication considerations, food and lifestyle, warnings, follow-up, and relevant source guidance.
- Medication content is for clinician consideration only. The workspace does not issue a prescription or assign a diagnosis or code. Confirm all allergies, interactions, contraindications, pregnancy context, findings, and local guidance before treatment.

## Browser behavior and limitations

- The workspace has no backend, API connection, transcription service, OCR, or clinical safety engine. Sign-in is local to the page and is not production authentication.
- Audio and PDF files stay in the browser; their contents are not transcribed, read, or analyzed. Use them as source material during clinician review.
- The note is assembled from the selected concern and typed patient context. The preparation timeline and review status are local to this browser session; no medical record is created or updated.
- Do not enter real credentials or patient information. Verify the note in the clinical record before use.
