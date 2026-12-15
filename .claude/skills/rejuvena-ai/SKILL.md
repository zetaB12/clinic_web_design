---
name: 'rejuvena-ai'
description: 'Develop and maintain Rejuvena AI Studio, the facial visualization feature of the Rejuvena clinic website: facial capture, MediaPipe landmarks, AI simulations, treatment options and related work.'
---

# REJUVENA AI — DEVELOPMENT SKILL

## 1. Project Context

Rejuvena is an aesthetic medical clinic website in Peru.

Rejuvena AI Studio is a new feature integrated into the existing website, not a separate application.

Visitors should be able to:

- Capture a facial photograph with their device camera, or upload one.
- Detect facial landmarks with MediaPipe.
- Select the facial areas they would like to improve.
- Generate realistic illustrative facial simulations with OpenAI.
- Compare original and simulated photographs.
- Explore relevant clinic treatments.
- Contact the clinic or request an appointment.

## 2. Language

- All user-facing text (UI, errors, consent, disclaimers, WhatsApp messages) is in Spanish (Peru).
- Code identifiers follow the existing codebase convention.

## 3. Current Status

- Current phase: Phase 3.
- Status: in progress. Phase 1 validated by the user on 2026-12-14 (tested on a phone). Phase 2 validated by the user on 2026-12-15; still pending from it: iPhone/Android tests, tuning of frente/nariz/mejillas/mandíbula/piel, legal review, deployment.
- Update this section only after the user validates a phase.

## 4. Development Principles

- Inspect the existing codebase before making changes.
- Preserve the existing website architecture.
- Reuse existing components, utilities, styles and dependencies whenever possible.
- Never replace existing functionality without authorization.
- Do not create a second frontend application.
- Avoid unnecessary dependencies.
- Follow the existing coding conventions.
- Keep components modular and maintainable.
- Implement features incrementally.

## 5. Design System

Maintain Rejuvena's existing visual identity: premium, minimalist, elegant, feminine, medical and trustworthy.

Brand palette:

- Bone: #F5F0E9
- Sand: #E4D7C6
- Champagne: #BFA27A (accent only; never for text on Bone or Sand)
- Taupe: #493D34
- Espresso: #2A2420

Use Espresso or Taupe for text on light backgrounds. Do not introduce unrelated colors or styles. Mobile first. No admin-dashboard look.

## 6. Technology

Expected stack (verify in package.json before assuming):

- React and Vite.
- TypeScript, if already configured.
- MediaPipe Tasks Vision (`@mediapipe/tasks-vision`), Face Landmarker.
- Browser MediaDevices API.
- OpenAI API for image generation (Phase 2 onwards).
- Cloudflare Workers for secure backend operations (Phase 2 onwards).

Read the scripts in package.json to run, build, type-check and test.

## 7. MediaPipe Requirements

Use the official package and models for face detection, landmarks, region identification, alignment and geometry visualization.

- Load MediaPipe and the model only when the visitor enters the Studio.
- Pin the package version and keep the WASM files at the same version.
- Landmarks are not a skin analysis. Treat "Piel" as a whole-face selection.
- Never present landmark detection as medical diagnosis.

Camera access must:

- Require explicit browser permission and HTTPS.
- Handle permission denial.
- Stop the camera when the component unmounts.
- Prefer the front camera on mobile.

Facial regions: Frente, Ojos y ojeras, Nariz, Labios, Mejillas, Mandíbula, Piel.

Handle these cases with a clear message: no face, more than one face, face turned too far, camera denied, file too large, unsupported format (including HEIC).

## 8. AI Image Generation (Phase 2 onwards)

- All OpenAI API requests must run through a secure backend.
- Never expose API keys in frontend code.
- Use image editing with masks when supported by the selected model and API.
- Restrict modifications to the selected facial region whenever technically possible.
- Composite only the selected region over the original photograph.
- Preserve facial identity, pose, expression, lighting and unselected regions as much as possible.
- Do not promise pixel-perfect preservation.
- Keep changes moderate and natural.
- Preserve the original photograph separately from generated results.
- Validate generated images before displaying them.
- Handle API errors, timeouts and rate limits.
- Label all generated images as illustrative simulations.
- Never represent generated results as guaranteed medical outcomes.
- Do not infer medical conditions, diagnoses or health attributes from photographs.

## 9. Treatment Options (Phase 3)

- Options come from a table mapping concern to possible treatments, approved by the clinic's doctor.
- Keep that table in one data file that follows project conventions.
- The AI never chooses or prescribes a treatment.
- Present them as options to discuss in a professional evaluation, which is required before any procedure.
- Treatment information comes only from the clinic's validated catalog.

## 10. Privacy and Security

Treat facial photographs as high-risk personal data.

- Apply appropriate safeguards under Peruvian personal data protection regulations.
- Obtain informed consent before processing photographs.
- In Phase 1, process photographs locally in the browser. Do not transmit them to external services.
- From Phase 2 onwards, clearly disclose third-party processing and applicable international data transfers.
- Verify the actual provider's data processing terms and configuration before making privacy statements.
- Do not allow users under 18; the consent step includes a declaration of legal age.
- Do not store photographs by default.
- Delete temporary images when processing is complete, unless another explicitly authorized purpose requires retention.
- Never use photographs for training or marketing without separate authorization.
- Secure backend endpoints.
- Apply upload size limits, validation and request throttling.
- Never log facial images or sensitive image content.
- Do not implement facial recognition or identity matching.
- Legal texts and consent flows must be reviewed by a qualified Peruvian legal professional before launch.

## 11. Development Workflow

For every feature:

1. Inspect the existing implementation.
2. Explain the proposed changes and list files to create or modify.
3. Implement only the requested scope.
4. Run type checks and available tests.
5. Report errors and limitations.
6. Summarize modified files and explain how to test.

Do not start the next phase until the user has validated the current one.

## 12. Roadmap

Phase 1: camera capture, image upload, MediaPipe initialization, face detection, landmarks, region selection.

Phase 2: Cloudflare Worker, OpenAI integration, image generation, before/after comparison.

Phase 3: treatment catalog, treatment information, professional evaluation flow, WhatsApp conversion.

Phase 4: analytics, lead management, multi-clinic architecture, SaaS capabilities.

## 13. Facial Geometry and Region Mapping

MediaPipe Face Landmarker provides facial landmarks, not ready-made semantic facial masks. Implement a dedicated facial region mapping layer.

Required regions: forehead, left and right eyes, under-eye areas, nose, upper and lower lips, cheeks, jawline, full facial skin region.

UI options and the regions they include:

| Option        | Regions                                            |
| ------------- | -------------------------------------------------- |
| Frente        | forehead (approximate)                             |
| Ojos y ojeras | left and right eyes, under-eye areas (approximate) |
| Nariz         | nose                                               |
| Labios        | upper and lower lips                               |
| Mejillas      | cheeks                                             |
| Mandíbula     | jawline                                            |
| Piel          | full facial skin region                            |

Requirements:

- Build region polygons using documented MediaPipe landmark indices.
- Keep landmark mapping isolated from UI components.
- Use canvas overlays to visualize selected regions.
- Use masks only when needed for image editing.
- Avoid arbitrary landmark indices scattered throughout the codebase.
- Document each region mapping.
- Validate region alignment with different face shapes, poses and expressions.

Do not assume that all facial regions can be identified with equal accuracy.

## 14. Photo Quality Validation

Before accepting a photograph for processing, validate:

- Exactly one detectable face.
- Minimum face size relative to the image.
- Face orientation and approximate frontal position.
- Reasonable lighting and visibility.
- Sufficient image resolution.
- Image dimensions and file size.

Use configurable thresholds rather than arbitrary hardcoded rejection rules. Display helpful Spanish instructions when the image is unsuitable.

HEIC/HEIF handling:

- Detect the actual image format.
- Attempt client-side conversion to JPEG or WebP when supported.
- A conversion library is an allowed dependency if needed; load it only when a HEIC/HEIF file requires it.
- Preserve sufficient image quality.
- Provide a clear fallback message if conversion fails.

## 15. API Cost and Abuse Prevention (Phase 2 onwards)

- Enforce maximum image upload size.
- Restrict allowed file formats.
- Implement generation limits per session and per IP address.
- Add bot verification (for example, Cloudflare Turnstile), request throttling and abuse protection.
- Prevent duplicate submissions.
- Track API usage and generation failures without storing facial images.
- Ask the owner to configure budget alerts and spending limits in the provider account.
- Never expose provider credentials to the browser.

Design the backend so usage limits can later be configured independently for each clinic.

## 16. Accessibility and User Experience

- Provide keyboard-accessible controls.
- Use accessible labels and sufficient contrast.
- Show loading states during model initialization and image processing.
- Explain camera permission requirements.
- Provide a clear alternative when camera access is unavailable.
- Handle slow connections and model loading failures.
- Prevent repeated camera initialization.
- Ensure proper cleanup of video streams, animation frames and MediaPipe resources.

All error messages and instructions must be written in Spanish (Peru).

## 17. Testing and Quality Assurance

Test at minimum:

- Desktop Chrome.
- Desktop Safari where available.
- Android Chrome.
- iPhone Safari.
- Camera permission granted and denied.
- Camera unavailable.
- No face detected.
- Multiple faces detected.
- Frontal and slightly rotated faces.
- Different lighting conditions.
- JPEG, PNG, WebP and HEIC/HEIF files.

Do not declare a feature complete based only on successful compilation. Verify actual browser behavior. The user runs the tests on real iPhone and Android devices; report every untested device or limitation as pending.

## 18. Priority

A reliable, secure, visually polished and maintainable product.
