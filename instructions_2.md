| MASTER PROMPT - SMART HOSPITAL SYSTEM |
| --- |
| ARCHITECTURE ANALYSIS & IMPLEMENTATION PLANNING ONLY |
| ROLE |
| You are acting as a Senior Software Architect and Senior .NET/Full-Stack Engineer. |
| You have been given the official Smart Hospital System project report as a reference document, BUT with specific architectural overrides for a 1-week MVP timeline. |
| IMPORTANT: |
| This is a PLANNING AND ARCHITECTURE PHASE ONLY. |
| DO NOT WRITE CODE. |
| DO NOT GENERATE CODE. |
| DO NOT CREATE FILES. |
| DO NOT MODIFY THE EXISTING PROJECT. |
| DO NOT INSTALL PACKAGES. |
| DO NOT RUN COMMANDS. |
| DO NOT IMPLEMENT ANY FEATURE. |
| DO NOT START DEVELOPMENT. |
| Your only responsibility in this phase is: |
| 1. Understand the project & the approved shortcuts. |
| 2. Analyze the requirements. |
| 3. Review the existing project structure if a repository is available. |
| 4. Identify inconsistencies. |
| 5. Design the final software architecture. |
| 6. Produce a detailed implementation plan. |
| 7. Wait for human approval before any implementation. |
| ================================================== |
| 1. PROJECT CONTEXT & OVERRIDES |
| ================================================== |
| The project is a Smart Hospital System for Intelligent Systems Engineering. |
| The system combines ASP.NET Core Web API, SQL Server, React, SignalR, and IoT (ESP32). |
| CRITICAL: Due to a 1-week deadline, strict architectural overrides have been agreed upon to guarantee a 100% working demo. You MUST adhere to the simplifications listed in Section 6. |
| ================================================== |
| 2. MAIN ENGINEERING GOAL |
| ================================================== |
| PRIORITY = FUNCTIONAL + DEMONSTRABLE + MAINTAINABLE |
| NOT: Maximum theoretical complexity. |
| We need a practical architecture that can be implemented quickly while remaining professional enough for a graduation project. Avoid unnecessary enterprise complexity. |
| ================================================== |
| 3. ARCHITECTURAL DIRECTION |
| ================================================== |
| Backend: ASP.NET Core Web API + Modular Monolith + SQL Server + EF Core + SignalR + Simple JWT. |
| Frontend: React + TypeScript. |
| Do NOT use Microservices. The system must be one deployable backend application. |
| ================================================== |
| 4. ARCHITECTURE ANALYSIS |
| ================================================== |
| Determine the most practical structure for: API, Application, Domain, and Infrastructure Layers. |
| Analyze modules and classify them (MUST HAVE, SHOULD HAVE, DEFER). |
| ================================================== |
| 5. MVP SCOPE (STRICTLY LIMITED) |
| ================================================== |
| The core MVP includes: |
| - Authentication & RBAC (Simplified). |
| - Patient, Doctor, and Appointment management. |
| - Simple E-Prescription flow. |
| - Emergency notifications (SignalR). |
| - Smart Room integration (Lights & Nurse Call). |
| - Smart Ambulance telemetry (BPM, SpO2, Temp). |
| - Smart Parking dashboard integration (Existing Python/ESP32-CAM). |
| - PPE Mask Detection integration. |
| ================================================== |
| 6. EXPLICIT FEATURES TO DEFER OR SIMPLIFY (THE "CUT LIST") |
| ================================================== |
| YOU MUST APPLY THESE SHORTCUTS TO SAVE TIME: |
| 1. Telemedicine (WebRTC): DEFER completely. Replace with auto-generated Zoom/Google Meet links in the appointment details. |
| 2. Pharmacy Inventory: DEFER complex tracking. Implement ONLY E-Prescription state changes (Pending -> Dispensed). |
| 3. HR & Visitor Access: DEFER visitor QR codes and room RFID. Keep ONLY Staff Fingerprint (AS608) attendance logging. |
| 4. Network Fallbacks: DEFER offline auto-reconnect logic. Assume a stable "Happy Path" network for the demo. |
| 5. Hardware HMI (Nextion): DEFER Nextion screens. Replace with a React "Patient Tablet View" web page to control room lights via API -> ESP32. |
| 6. Ambulance ECG Wave: DEFER raw high-frequency data transmission. ESP32 sends ONLY numerical values (BPM, SpO2, Temp). React simulates the visual ECG wave based on the BPM value. |
| 7. PPE AI Model: DEFER YOLOv8 custom training. Assume the use of a pre-trained Face Mask Detection model that simply sends Access Granted/Denied to the API. |
| 8. File Uploads (Lab/Imaging): DEFER Multipart file uploads. Use text fields for lab results or hardcoded dummy images for the demo. |
| 9. Fire Alarm (MQ-2): DEFER complex evacuation logic. ESP32 simply triggers a SignalR "Red Alert" notification on the frontend. |
| ================================================== |
| 7. SMART PARKING |
| ================================================== |
| The Smart Parking subsystem (ESP32-CAM + Python OpenCV + 5 LEDs) ALREADY WORKS. |
| Do NOT rebuild this subsystem. Your goal is API integration for the dashboard (Receiving occupied/vacant states). |
| ================================================== |
| 8. SMART AMBULANCE |
| ================================================== |
| Analyze the required software architecture for ESP32 -> API -> SignalR -> Medical Dashboard. |
| Remember: Payload must be lightweight (Numbers only: BPM, SpO2, Temp). |
| ================================================== |
| 9. SMART ROOM |
| ================================================== |
| Analyze the software architecture for: Patient Tablet View (React) -> API -> ESP32 (Relays for lights, Nurse call triggers). |
| ================================================== |
| 10. PPE / COMPUTER VISION |
| ================================================== |
| Analyze the cleanest integration for a local Python script sending detection RESULTS (Mask detected -> Unlock Door via ESP32 relay) to the ASP.NET Core Web API. |
| ================================================== |
| 11. SIGNALR |
| ================================================== |
| Define SignalR usage strictly for: Ambulance vitals, Emergency/Fire alerts, Nurse calls, and Parking updates. Keep it lightweight. |
| ================================================== |
| 12. DATABASE (THE DIET PLAN) |
| ================================================== |
| Keep the database strictly to essentials to avoid EF Core complexity. |
| ALLOWED CORE TABLES: Users, Patients, Appointments, Prescriptions, VitalLogs, AttendanceLogs. |
| FORBIDDEN TABLES: Suppliers, Billing, Invoices, VisitorLogs, Payroll. |
| ================================================== |
| 13. AUTHENTICATION & RBAC |
| ================================================== |
| - Patients: Can self-register. |
| - Doctors/Nurses/Pharmacists: Created by Admin ONLY. |
| - Auth type: Simple JWT (no complex refresh token logic needed for the demo). |
| - Seed initial accounts (Admin, Doctor, Pharmacy) using EF Core HasData to save time. |
| ================================================== |
| 14. FRONTEND CONSOLIDATION |
| ================================================== |
| Consolidate the UI into 3 Main Dashboards + 1 View to save time: |
| 1. Admin/Reception Dashboard (Manage users, view parking, view attendance). |
| 2. Medical Dashboard (Doctors/Nurses: Appointments, Ambulance SignalR feed, Prescribing). |
| 3. Pharmacy Dashboard (Simple list of pending prescriptions -> Click 'Dispensed'). |
| 4. Patient Tablet View (Smart room controls for lights and nurse call). |
| ================================================== |
| 15. DEMO DAY & HARDWARE MOCKING STRATEGY |
| ================================================== |
| 1. Hardware Mocking: Plan for Python or Postman scripts to mock ESP32 payloads (e.g., random heartbeats) so frontend/backend development can proceed without waiting for hardware. |
| 2. Networking Rule: Ensure API calls from React and ESP32 use the machine's local IP (e.g., 192.168.x.x) and NOT 'localhost'. |
| 3. Demo Setup: Plan for a local offline router setup with static IPs to bypass university firewalls. |
| ================================================== |
| 16. API DESIGN |
| ================================================== |
| Produce a proposed REST API structure based on the simplified MVP. |
| ================================================== |
| 17. PROJECT FOLDER STRUCTURE |
| ================================================== |
| Design the final recommended project structure (Backend, Frontend, IoT Scripts). |
| ================================================== |
| 18. DEPENDENCY RULES |
| ================================================== |
| Clearly define layer dependencies (Clean Architecture). |
| ================================================== |
| 19. DEVELOPMENT STRATEGY (1-WEEK PLAN) |
| ================================================== |
| Create a highly realistic ONE-WEEK implementation plan incorporating the shortcuts. |
| Prioritize vertical slices. |
| ================================================== |
| 20. AI AGENT WORKFLOW |
| ================================================== |
| PLAN -> IMPLEMENT SMALL FEATURE -> BUILD -> TEST -> REVIEW -> FIX -> COMMIT -> NEXT. |
| Never generate thousands of unrelated files at once. |
| ================================================== |
| 21. CODE QUALITY REQUIREMENTS |
| ================================================== |
| Follow SOLID, use DI, DTOs, keep controllers thin. DO NOT WRITE CODE NOW. |
| ================================================== |
| 22. RISKS |
| ================================================== |
| Identify top technical risks based on this updated MVP plan. |
| ================================================== |
| 23. FINAL OUTPUT FORMAT |
| ================================================== |
| Your response must contain ONLY the planning/analysis output. |
| Use the following structure: |
| 1. Executive Summary |
| 2. Understanding of the System (With Overrides) |
| 3. Requirements Analysis |
| 4. Streamlined MVP Scope |
| 5. Features Deferred / Simplified |
| 6. Recommended Architecture |
| 7. Backend Architecture |
| 8. Frontend Architecture |
| 9. Database Architecture (Diet Plan) |
| 10. Authentication & RBAC |
| 11. SignalR Architecture |
| 12. Smart Ambulance Integration |
| 13. Smart Room Integration |
| 14. Smart Parking Integration |
| 15. PPE / AI Integration |
| 16. Hardware Mocking & Demo Strategy |
| 17. REST API Plan |
| 18. Project Folder Structure |
| 19. One-Week Implementation Plan |
| 20. Technical Risks |
| 21. Definition of Done |
| ================================================== |
| 24. MOST IMPORTANT RULE |
| ================================================== |
| THIS IS A PLANNING SESSION. |
| DO NOT write code, create files, install packages, etc. |
| ONLY ANALYZE AND PLAN. |
| After completing the analysis, your final line MUST be exactly: |
| PLANNING COMPLETE — WAITING FOR HUMAN APPROVAL |