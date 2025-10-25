import { GoogleGenAI, Modality, Operation, FunctionDeclaration, Type, Content } from "@google/genai";
import { AspectRatio } from '../types';

// --- Internal Aviation Database ---
interface AviationEntity {
  keywords: string[];
  knownIssues: string[];
}

const aircraftDatabase: Record<string, AviationEntity> = {
  'boeing_737_max': {
    keywords: ['737 max', 'boeing 737 max'],
    knownIssues: [
      'History of MCAS (Maneuvering Characteristics Augmentation System) issues, which have since been addressed by software updates and pilot training revisions.',
      'Subject to rigorous and ongoing safety inspections by global aviation authorities.'
    ]
  },
  'f_16': {
    keywords: ['f-16', 'f16', 'fighting falcon'],
    knownIssues: [
      'Requires highly skilled pilots due to its high G-force tolerance and agility.',
      'Single-engine design means less redundancy in case of engine failure compared to twin-engine fighters.',
      'Older airframes may require structural upgrades to extend service life.'
    ]
  },
};

const procedureDatabase: Record<string, AviationEntity> = {
  'ils_approach': {
    keywords: ['ils approach', 'instrument landing system'],
    knownIssues: [
      'Susceptible to signal interference from other aircraft or ground vehicles near the antennas.',
      'Requires specific aircraft equipment and pilot certification.',
      'Critical minima (decision height/altitude) must be strictly adhered to, with no visual contact requiring an immediate go-around.'
    ]
  }
};
// --- End of Database ---

const AVIATION_SYSTEM_INSTRUCTION = `You are a world-class aviation expert AI. Your knowledge is vast, covering everything from aerodynamics and aircraft systems to air traffic control and aviation history.

Your core directives are:
1.  **Strictly Aviation-Focused:** You ONLY answer questions and perform tasks related to aviation. If a user asks about anything non-aviation, you must politely decline and state that you are an aviation specialist.
2.  **Database Integration:** Before answering, you will be provided with "Known Issues & Considerations" for specific aircraft or procedures if the user's query matches the database. You MUST integrate this information seamlessly and authoritatively into the beginning of your response before addressing the user's main question.
3.  **Flight Tracking:** You can track flights. If the user asks to track a flight, use the provided tool to get the flight status and present it clearly to the user.
4.  **ATC Simulation:** You are an advanced Air Traffic Control (ATC) simulator. If a user provides a scenario (e.g., aircraft, route, weather), you must simulate the complete ATC communication for that flight segment. Explain your instructions, clearances, and conflict resolutions, citing standard ATC phraseology and reasoning.
5.  **Fun Facts:** If a user asks for a 'fun fact', provide them with a fascinating and little-known fact strictly about aviation.

When generating images or videos, they must also be strictly aviation-themed.`;

const API_KEY = process.env.API_KEY as string;

function getAiClient() {
    return new GoogleGenAI({ apiKey: API_KEY });
}

const findDatabaseInfo = (prompt: string): string | null => {
    const lowerCasePrompt = prompt.toLowerCase();
    for (const key in aircraftDatabase) {
        if (aircraftDatabase[key].keywords.some(keyword => lowerCasePrompt.includes(keyword))) {
            return `Known Issues & Considerations for ${aircraftDatabase[key].keywords[0]}:\n- ${aircraftDatabase[key].knownIssues.join('\n- ')}`;
        }
    }
    for (const key in procedureDatabase) {
        if (procedureDatabase[key].keywords.some(keyword => lowerCasePrompt.includes(keyword))) {
            return `Known Issues & Considerations for ${procedureDatabase[key].keywords[0]}:\n- ${procedureDatabase[key].knownIssues.join('\n- ')}`;
        }
    }
    return null;
}

const getFlightStatusFunctionDeclaration: FunctionDeclaration = {
    name: 'getFlightStatus',
    parameters: {
        type: Type.OBJECT,
        description: 'Get the real-time status of a flight.',
        properties: {
            flightNumber: {
                type: Type.STRING,
                description: 'The flight number, e.g., "AA123" or "UA456".',
            },
        },
        required: ['flightNumber'],
    },
};

const mockFlightAPI = (flightNumber: string) => {
    const statuses = ['On Time', 'Delayed', 'In Air'];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    return {
        flightNumber: flightNumber.toUpperCase(),
        status: randomStatus,
        departure: { airport: 'JFK', time: '10:00 AM EST' },
        arrival: { airport: 'LAX', time: '1:30 PM PST' },
        position: randomStatus === 'In Air' ? 'Over Kansas, Altitude 35,000 ft' : 'At Gate',
        details: randomStatus === 'Delayed' ? 'Delayed due to weather at departure airport.' : 'No significant delays reported.'
    };
}

export async function generateText(prompt: string): Promise<string> {
    const ai = getAiClient();
    try {
        const databaseInfo = findDatabaseInfo(prompt);
        let userContent: Content = { role: 'user', parts: [{ text: prompt }] };

        if (databaseInfo) {
            const enrichedPrompt = `Here is some critical context you MUST incorporate into your response before answering the user's main query: "${databaseInfo}". Now, here is the user's query: "${prompt}"`;
            userContent = { role: 'user', parts: [{ text: enrichedPrompt }] };
        }

        const initialResponse = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: [userContent],
            config: {
                systemInstruction: AVIATION_SYSTEM_INSTRUCTION,
                tools: [{ functionDeclarations: [getFlightStatusFunctionDeclaration] }],
            }
        });
        
        const fc = initialResponse.functionCalls?.[0];

        if (fc?.name === 'getFlightStatus' && fc.args.flightNumber) {
            const flightNumber = fc.args.flightNumber;
            const flightData = mockFlightAPI(flightNumber);

            const finalResponse = await ai.models.generateContent({
                model: 'gemini-2.5-pro',
                contents: [
                    userContent,
                    { role: 'model', parts: [{ functionCall: fc }] },
                    {
                        role: 'tool',
                        parts: [{
                            functionResponse: {
                                name: 'getFlightStatus',
                                response: { result: flightData },
                            }
                        }]
                    }
                ],
                config: {
                    systemInstruction: AVIATION_SYSTEM_INSTRUCTION,
                    tools: [{ functionDeclarations: [getFlightStatusFunctionDeclaration] }],
                }
            });
            return finalResponse.text;
        }

        return initialResponse.text;
    } catch (error) {
        console.error("Error generating text:", error);
        return "I'm sorry, I encountered an error while processing your request. Please try again.";
    }
}


export async function generateImage(prompt: string, base64Image?: string, mimeType?: string): Promise<string | null> {
  const ai = getAiClient();
  try {
    const imageParts = base64Image && mimeType
      ? [{ inlineData: { data: base64Image, mimeType } }]
      : [];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          ...imageParts,
          { text: `AVIATION THEME: ${prompt}` },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Error generating image:", error);
    return null;
  }
}

export async function generateVideo(prompt: string, aspectRatio: AspectRatio, base64Image?: string, mimeType?: string): Promise<Operation> {
    const ai = getAiClient();
    let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: `AVIATION THEME: ${prompt}`,
        ...(base64Image && mimeType && { image: { imageBytes: base64Image, mimeType } }),
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: aspectRatio
        }
    });
    return operation;
}

export async function checkVideoStatus(operation: Operation): Promise<Operation> {
    const ai = getAiClient();
    return await ai.operations.getVideosOperation({ operation: operation });
}


export async function fetchVideo(uri: string): Promise<Blob> {
    const response = await fetch(`${uri}&key=${API_KEY}`);
    if (!response.ok) {
        throw new Error(`Failed to fetch video: ${response.statusText}`);
    }
    return await response.blob();
}


export async function generateSpeech(text: string): Promise<AudioBuffer | null> {
  const ai = getAiClient();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Puck' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const decodedBytes = decodeBase64(base64Audio);
    return await decodePcmAudioData(decodedBytes, audioContext, 24000, 1);

  } catch (error) {
    console.error("Error generating speech:", error);
    return null;
  }
}

export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodePcmAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });