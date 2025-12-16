export interface GeneratedDocument {
  latex: string;
  markdown: string;
  title?: string;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export type GenerationStatus = 'idle' | 'generating' | 'compiling' | 'success' | 'error';

export type DocTheme = 'standard' | 'modern' | 'academic' | 'minimalist' | 'retro';
