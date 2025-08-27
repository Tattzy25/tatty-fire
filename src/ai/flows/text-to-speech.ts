'use server';
/**
 * @fileOverview Converts text to speech using the Groq API.
 *
 * - textToSpeech - A function that handles the text-to-speech conversion.
 * - TextToSpeechOutput - The return type for the textToSpeech function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import Groq from 'groq-sdk';

const TextToSpeechInputSchema = z.string();

const TextToSpeechOutputSchema = z.object({
  media: z
    .string()
    .describe(
      "A data URI of the audio. Expected format: 'data:audio/wav;base64,<encoded_data>'."
    ),
});
export type TextToSpeechOutput = z.infer<typeof TextToSpeechOutputSchema>;


export async function textToSpeech(text: string): Promise<TextToSpeechOutput> {
  return textToSpeechFlow(text);
}

const textToSpeechFlow = ai.defineFlow(
  {
    name: 'textToSpeechFlow',
    inputSchema: TextToSpeechInputSchema,
    outputSchema: TextToSpeechOutputSchema,
  },
  async (query) => {
    const groq = new Groq({
        apiKey: process.env.GROQ_API_KEY,
    });
    
    const response = await groq.audio.speech.create({
        model: "playai-tts",
        voice: "Cheyenne-PlayAI",
        input: query,
        response_format: "wav"
    });

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    const base64Audio = audioBuffer.toString('base64');
    
    return {
      media: `data:audio/wav;base64,${base64Audio}`,
    };
  }
);
