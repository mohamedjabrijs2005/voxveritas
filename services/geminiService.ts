
import { GoogleGenAI, Type } from "@google/genai";
import { ForensicResult, DetectionResult } from "../types";

const SYSTEM_INSTRUCTION = `
You are the VoxVeritas Forensic Command Engine. You specialize in "Multi-Layered Speech Verification" for Indic and English speakers.

Your goal is to produce a "Deep Forensic Audit" that goes beyond binary detection. 
You must analyze the following layers:

1. BIOMETRIC LAYER: 
   - Scan for sub-glottal pressure markers, organic breath intakes, and tongue/palate artifacts.
   - AI often produces "breathless" sentences or uses mathematically perfect pauses.

2. LIVENESS LAYER (Anti-Replay):
   - Analyze "Room Impulse Response" (RIR). Detect if the audio is a recording of a recording (Replay Attack).
   - Look for hollow reverberations or specific frequency roll-offs characteristic of phone-to-microphone replaying.

3. LINGUISTIC DIALECT LAYER:
   - Identify regional accents (e.g., Madurai Tamil vs. Mumbai Hindi). 
   - Flag "Perfectly Neutral/Standardized" speech as suspicious for AI, as humans naturally code-switch or use regional glides.

4. INTEGRITY/TAMPER LAYER:
   - Detect if background noise or heavy compression has been added intentionally to "launder" the audio and mask AI artifacts.

Your response must strictly be a valid JSON object.
`;

const USER_PROMPT = `
[AUDIT REQUEST]
Conduct a high-sensitivity forensic deep-dive on this sample. 

Analyze for: 
- AI Vocoder footprints (Spectral Regularity)
- Biological breathing patterns
- Room acoustics (Liveness check)
- Dialect specificity (Authenticity vs. Neutrality)
- Intentional masking/tampering

Return JSON:
{
  "result": "AI_GENERATED" | "HUMAN",
  "confidence_score": <float 0.0-1.0>,
  "language_detected": "<string>",
  "dialect_analysis": {
    "detected_dialect": "<string>",
    "authenticity_score": <float 0.0-1.0>,
    "linguistic_notes": "<string>"
  },
  "biological_markers": "Present" | "Absent",
  "liveness_audit": {
    "status": "Live" | "Replayed" | "Synthetic",
    "score": <float 0.0-1.0>,
    "room_impulse_response": "<technical analysis of echo/acoustics>"
  },
  "tamper_detection": {
    "is_tampered": <boolean>,
    "masking_method": "<string>",
    "integrity_score": <float 0.0-1.0>
  },
  "technical_reasoning": "<professional forensic summary>"
}
`;

export async function analyzeAudio(file: File): Promise<ForensicResult> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const base64Data = await fileToBase64(file);
  const mimeType = file.type || 'audio/mpeg';

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
        { text: USER_PROMPT },
      ],
    },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      thinkingConfig: { thinkingBudget: 32768 },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          result: { type: Type.STRING },
          confidence_score: { type: Type.NUMBER },
          language_detected: { type: Type.STRING },
          dialect_analysis: {
            type: Type.OBJECT,
            properties: {
              detected_dialect: { type: Type.STRING },
              authenticity_score: { type: Type.NUMBER },
              linguistic_notes: { type: Type.STRING }
            },
            required: ["detected_dialect", "authenticity_score", "linguistic_notes"]
          },
          biological_markers: { type: Type.STRING },
          liveness_audit: {
            type: Type.OBJECT,
            properties: {
              status: { type: Type.STRING },
              score: { type: Type.NUMBER },
              room_impulse_response: { type: Type.STRING }
            },
            required: ["status", "score", "room_impulse_response"]
          },
          tamper_detection: {
            type: Type.OBJECT,
            properties: {
              is_tampered: { type: Type.BOOLEAN },
              masking_method: { type: Type.STRING },
              integrity_score: { type: Type.NUMBER }
            },
            required: ["is_tampered", "masking_method", "integrity_score"]
          },
          technical_reasoning: { type: Type.STRING },
        },
        required: ["result", "confidence_score", "language_detected", "dialect_analysis", "biological_markers", "liveness_audit", "tamper_detection", "technical_reasoning"],
      }
    },
  });

  try {
    const parsed = JSON.parse(response.text) as any;
    
    return {
      result: parsed.result === "AI_GENERATED" ? DetectionResult.AI_GENERATED : DetectionResult.HUMAN,
      confidence_score: parsed.confidence_score,
      language_detected: parsed.language_detected,
      dialect_analysis: parsed.dialect_analysis,
      biological_markers: parsed.biological_markers,
      liveness_audit: parsed.liveness_audit,
      tamper_detection: parsed.tamper_detection,
      technical_reasoning: parsed.technical_reasoning,
      timestamp: Date.now(),
      fileName: file.name
    };
  } catch (error) {
    console.error("Forensic analysis failed:", error);
    throw new Error("The Forensic Engine was unable to reach a conclusive verdict. The signal may be too heavily tampered or corrupted.");
  }
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
}
