import { GoogleGenAI, Type } from "@google/genai";
import { Booking } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const MODEL_NAME = 'gemini-3-flash-preview';

export const analyzeSchedule = async (
  currentDate: string,
  bookings: Booking[],
  query: string
): Promise<string> => {
  if (!apiKey) {
    return "Խնդրում եմ տրամադրել API Key Ձեր ծրագրի կարգավորումներում Gemini-ն օգտագործելու համար:";
  }

  const systemInstruction = `
    Դու ձայնագրման ստուդիայի (recording studio) խելացի օգնական ես: 
    Քո անունը StudioFlow AI է:
    Պատասխանիր հայերենով (Armenian language):
    
    Տվյալներ:
    Այսօրվա ամսաթիվը: ${currentDate}
    Գրանցված ժամերը (Bookings): ${JSON.stringify(bookings)}
    
    Հրահանգներ:
    1. Եթե հարցը ազատ ժամերի մասին է, ստուգիր "bookings" ցուցակը և գտիր ազատ միջակայքերը:
    2. Աշխատանքային ժամերը 10:00 - 23:00 են:
    3. Եթե հարցնում են հասույթի մասին, հաշվարկիր ընդհանուր գումարը (price):
    4. Եղիր քաղաքավարի և օգտակար:
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: query,
      config: {
        systemInstruction: systemInstruction,
        thinkingConfig: { thinkingBudget: 0 } // Low latency
      }
    });

    return response.text || "Ներողություն, չեմ կարող պատասխանել այս պահին:";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Տեղի ունեցավ սխալ AI-ի հետ կապվելիս:";
  }
};
