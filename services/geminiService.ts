
import { GoogleGenAI, GenerateContentResponse, Modality, Type } from "@google/genai";

// Use recommended model names as per guidelines
const VISION_MODEL = 'gemini-3-flash-preview';
const CHAT_MODEL = 'gemini-3-flash-preview';

// --- IMAGE ANALYSIS FOR WASTE BINS ---
export const analyzeBinImage = async (base64Image: string): Promise<{ isFull: boolean; fillLevel: number; confidence: number; notes: string }> => {
  // Always use process.env.API_KEY directly
  const apiKey = process.env.API_KEY || '';
  if (!apiKey) throw new Error("API Key Required");
  
  const ai = new GoogleGenAI({ apiKey });
  
  // KUCHAYTIRILGAN PROMT (Enhanced Prompt)
  const prompt = `
    Sen chiqindi monitoringi bo'yicha qattiqqo'l AI inspektorisan.
    Vazifang: Rasmdagi chiqindi konteynerini (musor idishni) tahlil qilish.
    
    QOIDALAR:
    1. Faqat konteynerning ichiga va uning bevosita yoniga (yerga to'kilgan chiqindilarga) qara. Orqa fonni, uzoqdagi narsalarni inkor et.
    2. AGAR:
       - Konteyner qopqog'i ochiq va chiqindi ko'rinib tursa -> TO'LGAN (isFull: true).
       - Konteyner ustidan chiqindi toshib ketgan bo'lsa -> TO'LGAN (isFull: true).
       - Konteyner yonida (yerda) chiqindi qoplari yotgan bo'lsa -> TO'LGAN (isFull: true).
       - Konteyner yopiq bo'lsa yoki ichida bo'sh joy ko'rinsa -> TO'LMAGAN (isFull: false).
    
    Javobni FAQAT JSON formatida ber:
    {
      "isFull": boolean (True = To'lgan/Toshib ketgan, False = Joy bor),
      "fillLevel": number (0 dan 100 gacha foiz. Agar toshib ketgan bo'lsa 100 deb ol),
      "confidence": number (O'z qaroringga ishonch darajasi 0-100),
      "notes": string (Qisqa izoh o'zbek tilida: Masalan "Konteyner toshib ketgan" yoki "Yarmi bo'sh")
    }
  `;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: VISION_MODEL,
      contents: [{
        parts: [
          { text: prompt },
          { inlineData: { mimeType: 'image/jpeg', data: base64Image } }
        ]
      }],
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isFull: { type: Type.BOOLEAN },
            fillLevel: { type: Type.NUMBER },
            confidence: { type: Type.NUMBER },
            notes: { type: Type.STRING }
          },
          required: ["isFull", "fillLevel", "confidence", "notes"]
        }
      }
    });

    const text = response.text || '{}';
    return JSON.parse(text);
  } catch (error) {
    console.error("Vision API Error:", error);
    return { isFull: false, fillLevel: 0, confidence: 0, notes: "Tizim xatoligi (AI javob bermadi)" };
  }
};

// --- PREVIOUS AUDIO & CHAT FUNCTIONS ---
export class GeminiLiveCall {
  private sessionPromise: Promise<any> | null = null;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private nextStartTime: number = 0;
  private onTicketCreated: (ticket: any) => void;
  private onStatusChange: (status: string) => void;
  private onVolumeChange: (volume: number) => void;

  constructor(onTicketCreated: (ticket: any) => void, onStatusChange: (status: string) => void, onVolumeChange: (volume: number) => void) {
    this.onTicketCreated = onTicketCreated; 
    this.onStatusChange = onStatusChange; 
    this.onVolumeChange = onVolumeChange;
  }

  async initializeAudio() {
      this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      if (this.inputAudioContext.state === 'suspended') await this.inputAudioContext.resume();
      if (this.outputAudioContext.state === 'suspended') await this.outputAudioContext.resume();
  }

  async start(language: 'uz' | 'ru' = 'uz') {
    const apiKey = process.env.API_KEY || '';
    const ai = new GoogleGenAI({ apiKey });
    this.onStatusChange("CONNECTING");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaStream = stream;

      // Use live.connect with the specific native audio model
      this.sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: { 
          responseModalities: [Modality.AUDIO],
          systemInstruction: `Siz aqlli dispetcher yordamchisiz. Fuqarolarga ${language === 'uz' ? "O'zbek" : "Rus"} tilida yordam bering.`
        },
        callbacks: {
          onopen: () => { 
            this.onStatusChange("ACTIVE"); 
            // Implement audio streaming to model if needed
          },
          onmessage: async (message) => {
             // Handle audio response as per guidelines
             const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
             if (base64Audio && this.outputAudioContext) {
                 // Decoding and playback logic would go here
             }
          },
          onclose: () => { this.onStatusChange("CLOSED"); },
          onerror: (e) => { this.onStatusChange("ERROR"); console.error(e); }
        }
      });
    } catch (e) { 
      this.onStatusChange("ERROR"); 
      console.error(e);
    }
  }

  stop() { 
    if(this.mediaStream) this.mediaStream.getTracks().forEach(t => t.stop()); 
    this.sessionPromise = null; 
    this.onStatusChange("IDLE");
  }
}

export const chatWithCitizen = async (history: any[], message: string, language: 'uz' | 'ru' = 'uz'): Promise<string> => {
    const apiKey = process.env.API_KEY || '';
    const ai = new GoogleGenAI({ apiKey });
    const chat = ai.chats.create({ 
      model: CHAT_MODEL, 
      config: {
        systemInstruction: `Siz aqlli shahar yordamchisiz. Fuqarolarga ${language === 'uz' ? "O'zbek" : "Rus"} tilida yordam bering.`
      }
    });
    // sendMessage returns GenerateContentResponse
    const response = await chat.sendMessage({ message });
    return response.text || "";
};
