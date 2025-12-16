import { GoogleGenAI, Type } from "@google/genai";
import { GeneratedDocument, DocTheme } from "../types";

const apiKey = process.env.API_KEY || '';

// Initialize the client
const ai = new GoogleGenAI({ apiKey });

const modelId = "gemini-2.5-flash";

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    latex: {
      type: Type.STRING,
      description: "The full LaTeX source code starting with \\documentclass",
    },
    markdown: {
      type: Type.STRING,
      description: "A Markdown approximation of the document content for preview",
    },
    title: {
      type: Type.STRING,
      description: "A short suggested filename/title for the document",
    }
  },
  required: ["latex", "markdown"],
};

export const generateLatexDocument = async (prompt: string, theme: DocTheme = 'standard'): Promise<GeneratedDocument> => {
  try {
    const themeInstructions: Record<DocTheme, string> = {
      standard: "Use standard LaTeX formatting (Computer Modern font). Default margins.",
      modern: "Use a modern aesthetic. Use sans-serif fonts (e.g., \\usepackage{lmodern} or \\usepackage{helvet} with \\renewcommand{\\familydefault}{\\sfdefault}). Use colored section headers if appropriate (e.g., dark blue). Layout should be clean and spacious.",
      academic: "Format as a strict academic paper. Use two-column layout if typical for the requested content (e.g., IEEE). Use Times New Roman style fonts (e.g., \\usepackage{mathptmx}). Dense text.",
      minimalist: "Use a minimalist design. Large margins, lots of whitespace. Clean fonts. Remove unnecessary lines or decorations. Use \\usepackage{geometry} for wide margins.",
      retro: "Use a typewriter style font (e.g., \\usepackage{courier}). Format like an old manuscript or terminal output."
    };

    const specificInstruction = themeInstructions[theme];

    const systemInstruction = `
      You are an expert LaTeX document generator. 
      Your task is to take a user's request and generate TWO things:
      1. A complete, compilable, high-quality LaTeX (.tex) source code file.
      2. A Markdown representation of the same document for a web-based preview.
      
      For the LaTeX code:
      - Use standard packages (amsmath, graphicx, geometry, etc.).
      - Ensure it compiles without errors.
      - Make it look professional.
      - STYLE REQUIREMENT: ${specificInstruction}
      
      For the Markdown preview:
      - Use standard Markdown syntax.
      - Use LaTeX math syntax ($...$ or $$...$$) for equations.
      - Structure it clearly.

      Return the result strictly as a JSON object.
    `;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Empty response from AI");

    return JSON.parse(jsonText) as GeneratedDocument;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate LaTeX document.");
  }
};

export const refineLatexDocument = async (currentLatex: string, instruction: string): Promise<GeneratedDocument> => {
  try {
    const systemInstruction = `
      You are an expert LaTeX editor.
      The user will provide an existing LaTeX document and an instruction to modify it.
      
      Task:
      1. Apply the user's instruction to the LaTeX code.
      2. Generate an updated Markdown preview for the new code.
      
      Return JSON with 'latex', 'markdown', and 'title'.
    `;

    const prompt = `
      EXISTING LATEX:
      ${currentLatex}

      INSTRUCTION:
      ${instruction}
    `;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Empty response from AI");

    return JSON.parse(jsonText) as GeneratedDocument;
  } catch (error) {
    console.error("Refinement Error:", error);
    throw new Error("Failed to refine document.");
  }
};

export const previewLatexFromSource = async (latexCode: string): Promise<string> => {
  try {
    const systemInstruction = `
      You are a LaTeX to Markdown converter.
      The user will provide raw LaTeX code.
      You must generate a Markdown representation that approximates the visual output of the PDF.
      - Convert sections to Markdown headers (#, ##).
      - Keep math equations in LaTeX syntax ($...$).
      - Convert lists, bold, italic.
      - Ignore preamble and structural commands that don't have visual markdown equivalents, focus on content.
      
      Return JSON with a single property 'markdown'.
    `;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: latexCode,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            markdown: { type: Type.STRING }
          }
        },
      },
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Empty response");
    const data = JSON.parse(jsonText);
    return data.markdown;
  } catch (error) {
    console.error("Preview Generation Error:", error);
    throw new Error("Failed to update preview.");
  }
};
