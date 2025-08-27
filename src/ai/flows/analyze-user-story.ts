'use server';

/**
 * @fileOverview This file defines a Genkit flow for analyzing a user's life story to identify key moments, emotions, and tone.
 *
 * - analyzeUserStory - A function that handles the analysis of the user story.
 * - AnalyzeUserStoryInput - The input type for the analyzeUserStory function.
 * - AnalyzeUserStoryOutput - The return type for the analyzeUserStory function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeUserStoryInputSchema = z.object({
  userStory: z
    .string()
    .describe('The user provided story of their life, or a significant event in their life.'),
});
export type AnalyzeUserStoryInput = z.infer<typeof AnalyzeUserStoryInputSchema>;

const AnalyzeUserStoryOutputSchema = z.object({
  keyMoments: z
    .array(z.string())
    .describe('A list of key moments identified in the user story.'),
  emotions: z
    .array(z.string())
    .describe('A list of emotions expressed in the user story.'),
  tone: z
    .string()
    .describe('The overall tone of the user story (e.g., joyful, somber, reflective).'),
  summary: z.string().describe('A summary of the user story.'),
});
export type AnalyzeUserStoryOutput = z.infer<typeof AnalyzeUserStoryOutputSchema>;

export async function analyzeUserStory(input: AnalyzeUserStoryInput): Promise<AnalyzeUserStoryOutput> {
  return analyzeUserStoryFlow(input);
}

const analyzeUserStoryPrompt = ai.definePrompt({
  name: 'analyzeUserStoryPrompt',
  input: {schema: AnalyzeUserStoryInputSchema},
  output: {schema: AnalyzeUserStoryOutputSchema},
  prompt: `You are an AI agent specializing in analyzing life stories to identify key moments, emotions, and tone for tattoo design.

  Analyze the following user story and identify key moments, emotions, overall tone, and provide a summary of the story.

  User Story: {{{userStory}}}

  - Key Moments: List the key moments identified in the user story.
  - Emotions: List the primary emotions expressed in the user story.
  - Tone: Describe the overall tone of the story (e.g., joyful, somber, reflective).
  - Summary: Provide a concise summary of the user story.
  
  Output the information as a valid JSON object.`,
});

const analyzeUserStoryFlow = ai.defineFlow(
  {
    name: 'analyzeUserStoryFlow',
    inputSchema: AnalyzeUserStoryInputSchema,
    outputSchema: AnalyzeUserStoryOutputSchema,
  },
  async input => {
    const {output} = await analyzeUserStoryPrompt(input);
    return output!;
  }
);
