# VoxVeritas: Forensic Audio Deepfake Detector

VoxVeritas is a high-fidelity, SaaS-ready forensic tool designed to detect synthetic speech and AI-generated audio deepfakes. Built for journalists, forensic labs, and security professionals, it utilizes multi-layered analysis to verify audio authenticity.

## 🚀 Key Features

- **Multi-Layered Analysis:**
  - **Biometric Layer:** Scans for organic breath patterns and glottal artifacts.
  - **Liveness Audit:** Detects "Room Impulse Response" to prevent replay attacks.
  - **Linguistic Layer:** Analyzes dialect authenticity (Indic & English).
  - **Integrity Check:** Detects intentional masking or signal tampering.
- **On-Spot Recording:** Capture live intelligence directly within the workstation.
- **Secure Authentication:** Built-in session management and "Forensic Audit Trail".
- **Developer Portal:** API key management for external integrations.
- **Indic Language Support:** Optimized for Tamil, Hindi, Malayalam, Telugu, and English.

## 🛠️ Technical Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS
- **AI Engine:** Google Gemini 2.5/3 Pro (Forensic Command Engine)
- **Icons:** Lucide React
- **Security:** AES-256 conceptual security layer for audit logs

## 📦 Setup & Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/YOUR_USERNAME/voxveritas.git
    ```
2.  **Configure Environment Variables:**
    Ensure your `process.env.API_KEY` is configured with a valid Google Gemini API key.
3.  **Run the Application:**
    The project is structured as an ES6 module application. Serve the `index.html` using a local development server (like VS Code Live Server or Vite).

## 🛡️ Forensic Audit Trail

Every scan performed by an authorized operative is logged in the "Audit Trail" dashboard, allowing for historical case review and trend analysis of AI detection across sessions.

## ⚖️ License

Proprietary - Developed for Forensic Intelligence and Social Good.
