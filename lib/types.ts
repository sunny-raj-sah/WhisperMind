export type SuggestionType = "question" | "talking_point" | "fact_check" | "clarification" | "answer";

export interface Suggestion {
  id: string;
  type: SuggestionType;
  title: string;
  preview: string;
  timestamp: number;
}

export interface SuggestionBatch {
  id: string;
  suggestions: Suggestion[];
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface TranscriptChunk {
  id: string;
  text: string;
  timestamp: number;
}

export interface Settings {
  suggestionPrompt: string;
  chatPrompt: string;
  suggestionContextLines: number;
  chatContextLines: number;
  refreshInterval: number;
}

export const DEFAULT_SETTINGS: Settings = {
  suggestionPrompt: `Based on the meeting transcript, generate 3 highly contextual suggestions. Consider: what question would move the conversation forward? what claim needs fact-checking? what talking point is being missed? what needs clarification? what question was just asked that deserves a direct answer? Mix types for maximum value.`,
  chatPrompt: `You are a brilliant meeting copilot with deep expertise across business, technology, strategy, and communication. Provide detailed, actionable answers that a top consultant would give.`,
  suggestionContextLines: 30,
  chatContextLines: 60,
  refreshInterval: 30000,
};
