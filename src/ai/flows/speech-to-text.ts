'use server';
/**
 * @fileOverview Transcribes audio to text using the Groq API.
 *
 * - speechToText - A function that handles the speech-to-text conversion.
 * - SpeechToTextInput - The input type for the speechToText function.
 * - SpeechToTextOutput - The return type for the speechToText function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import Groq from 'groq-sdk';
import { Readable } from 'stream';

const SpeechToTextInputSchema = z.object({
    audioDataUri: z.string().describe("The audio data as a data URI. Expected format: 'data:audio/webm;base64,<encoded_data>'."),
});
export type SpeechToTextInput = z.infer<typeof SpeechToTextInputSchema>;

const SpeechToTextOutputSchema = z.object({
    text: z.string().describe('The transcribed text from the audio.'),
});
export type SpeechToTextOutput = z.infer<typeof SpeechToTextOutputSchema>;


export async function speechToText(input: SpeechToTextInput): Promise<SpeechToTextOutput> {
    return speechToTextFlow(input);
}

const speechToTextFlow = ai.defineFlow(
    {
        name: 'speechToTextFlow',
        inputSchema: SpeechToTextInputSchema,
        outputSchema: SpeechToTextOutputSchema,
    },
    async (input) => {
        const groq = new Groq({
            apiKey: process.env.GROQ_API_KEY,
        });

        const buffer = Buffer.from(input.audioDataUri.split(',')[1], 'base64');
        const readable = new Readable();
        readable._read = () => {}; 
        readable.push(buffer);
        readable.push(null); 

        const transcription = await groq.audio.transcriptions.create({
            file: {
                // @ts-ignore
                readable,
                name: 'audio.webm'
            },
            model: "whisper-large-v3-turbo",
            response_format: "verbose_json",
            language: "en",
            temperature: 0.0,
        });

        return {
            text: transcription.text,
        };
    }
);
