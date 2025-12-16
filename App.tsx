import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Loader2, AlertCircle, FileText, ChevronRight, Wand2, Layout, FilePlus, PenTool, ArrowLeft, Palette } from 'lucide-react';
import { generateLatexDocument, refineLatexDocument, previewLatexFromSource } from './services/geminiService';
import LatexEditor from './components/LatexEditor';
import DocumentPreview from './components/DocumentPreview';
import { GeneratedDocument, DocTheme } from './types';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';

// Boilerplate for manual creation - Double backslashes used for correct string escaping
const MANUAL_BOILERPLATE = `\\documentclass{article}
\\usepackage{amsmath}
\\usepackage{graphicx}
\\usepackage{geometry}

\\title{My New Document}
\\author{Author Name}
\\date{\\today}

\\begin{document}

\\maketitle

\\section{Introduction}
Start typing your document here...

\\subsection{Mathematics}
Here is an example equation:
$$ E = mc^2 $$

\\end{document}
`;

const MANUAL_MARKDOWN_INIT = `# My New Document

**Author Name** - *Today*

## Introduction
Start typing your document here...

### Mathematics
Here is an example equation:
$$ E = mc^2 $$
`;

// Categorized Templates
const TEMPLATES = {
  academic: [
    { label: "Research Paper (IEEE)", prompt: "Create an IEEE style academic research paper template with abstract, intro, and 2 columns." },
    { label: "Lab Report", prompt: "Create a physics lab report template with Introduction, Methods, Results, and Discussion." },
    { label: "Thesis Chapter", prompt: "Create a thesis chapter template with formal formatting and bibliography placeholder." },
  ],
  professional: [
    { label: "Modern Resume", prompt: "Create a modern, clean, single-page resume template with skills, experience, and education sections." },
    { label: "Cover Letter", prompt: "Create a professional business cover letter template." },
    { label: "Meeting Minutes", prompt: "Create a formal meeting minutes document with attendees, agenda, and action items." },
    { label: "Invoice", prompt: "Create a professional invoice template with a table for items and total calculation." },
  ],
  education: [
    { label: "Math Worksheet", prompt: "Create a math homework worksheet with 5 algebra problems and space for answers." },
    { label: "Exam Paper", prompt: "Create a formal exam paper template with multiple choice questions section." },
    { label: "Cheat Sheet", prompt: "Create a 2-column cheat sheet template for formulas and notes." },
  ],
  personal: [
    { label: "Recipe Card", prompt: "Create a stylized recipe card template with ingredients list and instructions." },
    { label: "Journal Entry", prompt: "Create a personal daily journal entry template." },
  ]
};

// Main App Content Component
function AppContent() {
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState<'idle' | 'generating' | 'compiling' | 'success' | 'error'>('idle');
  const [currentDoc, setCurrentDoc] = useState<GeneratedDocument | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'academic' | 'professional' | 'education' | 'personal'>('professional');
  const [compileStatus, setCompileStatus] = useState<string>('Compiling...');
  
  // Use Global Theme Context
  const { theme, setTheme } = useTheme();
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [prompt]);

  // Auto-save: Load on mount
  useEffect(() => {
    const saved = localStorage.getItem('latexgen_autosave');
    if (saved) {
      try {
        const doc = JSON.parse(saved);
        // Only restore if it looks valid
        if (doc && doc.latex && doc.markdown) {
          setCurrentDoc(doc);
          setStatus('success'); // Assume success state to show editor
        }
      } catch (e) {
        console.error("Failed to load auto-save", e);
      }
    }
  }, []);

  // Auto-save: Save every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentDoc) {
        localStorage.setItem('latexgen_autosave', JSON.stringify(currentDoc));
      }
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, [currentDoc]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim() || status === 'generating' || status === 'compiling') return;

    setStatus('generating');
    setErrorMsg('');
    const originalDoc = currentDoc; 
    
    try {
      let result: GeneratedDocument;
      
      if (currentDoc) {
        result = await refineLatexDocument(currentDoc.latex, prompt);
      } else {
        result = await generateLatexDocument(prompt, theme);
      }
      
      setCurrentDoc(result);
      setPrompt(''); 
      setStatus('success');
      
      // Save immediately after generation
      localStorage.setItem('latexgen_autosave', JSON.stringify(result));
    } catch (err: any) {
      console.error(err);
      setStatus('error');
      setErrorMsg(err.message || "Something went wrong.");
      if (originalDoc) setCurrentDoc(originalDoc);
    }
  };

  const handleManualCompile = async () => {
    if (!currentDoc || status === 'compiling') return;
    setStatus('compiling');
    setCompileStatus('Lexing...');

    // Simulate detailed progress steps since we can't get real-time feedback from the single API call
    const timer1 = setTimeout(() => setCompileStatus('Parsing...'), 600);
    const timer2 = setTimeout(() => setCompileStatus('Generating Preview...'), 1500);

    try {
      const markdown = await previewLatexFromSource(currentDoc.latex);
      setCurrentDoc(prev => {
        const updated = prev ? { ...prev, markdown } : null;
        if (updated) {
          localStorage.setItem('latexgen_autosave', JSON.stringify(updated));
        }
        return updated;
      });
      setStatus('success');
    } catch (err: any) {
      setStatus('error');
      setErrorMsg("Failed to update preview: " + err.message);
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setCompileStatus('Compiling...'); // Reset
    }
  };

  const handleEditorChange = (newCode: string) => {
    if (currentDoc) {
      setCurrentDoc({ ...currentDoc, latex: newCode });
    }
  };

  const handleStartManual = () => {
    const doc = {
      latex: MANUAL_BOILERPLATE,
      markdown: MANUAL_MARKDOWN_INIT,
      title: 'Untitled'
    };
    setCurrentDoc(doc);
    setStatus('success');
    localStorage.setItem('latexgen_autosave', JSON.stringify(doc));
  };

  const startNew = () => {
    setPrompt('');
    setStatus('idle');
    setCurrentDoc(null);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-100 font-sans selection:bg-blue-500/30">
      
      {/* Header */}
      <header className="flex-none h-16 border-b border-gray-800 bg-gray-900/80 backdrop-blur-md flex items-center justify-between px-4 md:px-6 z-20">
        <div className="flex items-center space-x-3 cursor-pointer group" onClick={startNew}>
          <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
            <span className="font-serif font-bold italic text-white text-lg">Tx</span>
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight text-gray-100 group-hover:text-white transition-colors">LaTeXGen</h1>
          </div>
        </div>
        
        {currentDoc && (
          <div className="absolute left-1/2 transform -translate-x-1/2 hidden md:block">
            <span className="text-sm font-medium text-gray-400 bg-gray-800/50 px-4 py-1 rounded-full border border-gray-700/50 flex items-center gap-2">
              <FileText size={14} className="text-blue-400"/>
              {currentDoc.title || 'Untitled Document'}
            </span>
          </div>
        )}

        <div className="flex items-center space-x-4 text-sm">
          {currentDoc && (
            <button 
              onClick={startNew}
              className="text-gray-400 hover:text-white transition-colors flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-800"
            >
              <ArrowLeft size={16} /> <span className="hidden sm:inline">Back to Home</span>
            </button>
          )}
          <div className="h-4 w-px bg-gray-800 hidden sm:block"></div>
          <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">v2.1.1</span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex overflow-hidden relative">
        
        {/* LANDING / EMPTY STATE */}
        {status === 'idle' && !currentDoc && (
          <div className="absolute inset-0 overflow-y-auto custom-scrollbar">
            <div className="min-h-full flex flex-col items-center justify-center p-6 md:p-12 max-w-5xl mx-auto w-full">
              
              <div className="text-center mb-10 animate-fade-in-up">
                <h2 className="text-4xl md:text-5xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-purple-400 to-white">
                  Professional Documents, Simplified.
                </h2>
                <p className="text-gray-400 text-lg max-w-2xl mx-auto leading-relaxed">
                  Generate complex LaTeX documents with AI, complete with styling themes. 
                  Or code from scratch with a live preview.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full max-w-5xl mb-12">
                
                {/* Option 1: AI Generation */}
                <div className="bg-gray-900/50 border border-gray-800 hover:border-blue-500/30 rounded-2xl p-6 md:p-8 transition-all hover:bg-gray-800 hover:shadow-2xl hover:shadow-blue-900/10 flex flex-col group relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                      <Sparkles size={100} />
                   </div>
                   <div className="flex items-center justify-between mb-4">
                     <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform duration-300">
                       <Wand2 size={24} />
                     </div>
                     
                     {/* Theme Selector */}
                     <div className="flex items-center gap-2 bg-gray-950 rounded-lg p-1 border border-gray-700">
                        <Palette size={14} className="text-gray-400 ml-2" />
                        <select 
                          value={theme}
                          onChange={(e) => setTheme(e.target.value as DocTheme)}
                          className="bg-transparent text-xs text-gray-300 focus:outline-none p-1 cursor-pointer"
                        >
                          <option value="standard">Standard Theme</option>
                          <option value="modern">Modern Sans</option>
                          <option value="academic">Academic Serif</option>
                          <option value="minimalist">Minimalist</option>
                          <option value="retro">Retro Typewriter</option>
                        </select>
                     </div>
                   </div>

                   <h3 className="text-xl font-bold text-white mb-2">Generate with AI</h3>
                   <p className="text-gray-400 text-sm mb-6 flex-grow">
                     Describe your document and choose a theme. The AI handles the LaTeX complexity for you.
                   </p>
                   <div className="relative">
                      <input 
                        type="text" 
                        placeholder="e.g. 'Math worksheet with 5 integrals'"
                        className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all pr-10"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSubmit();
                        }}
                      />
                      <button 
                        onClick={() => handleSubmit()}
                        disabled={!prompt.trim()}
                        className="absolute right-2 top-2 p-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-500 disabled:opacity-0 disabled:pointer-events-none transition-all"
                      >
                        <ChevronRight size={16} />
                      </button>
                   </div>
                </div>

                {/* Option 2: Manual Creation */}
                <button 
                  onClick={handleStartManual}
                  className="bg-gray-900/50 border border-gray-800 hover:border-emerald-500/30 rounded-2xl p-6 md:p-8 transition-all hover:bg-gray-800 hover:shadow-2xl hover:shadow-emerald-900/10 flex flex-col text-left group relative overflow-hidden"
                >
                   <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                      <PenTool size={100} />
                   </div>
                   <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center mb-6 text-emerald-400 group-hover:scale-110 transition-transform duration-300">
                     <FilePlus size={24} />
                   </div>
                   <h3 className="text-xl font-bold text-white mb-2">Start from Scratch</h3>
                   <p className="text-gray-400 text-sm mb-6 flex-grow">
                     Open a blank editor with a standard template. You have full control over the code.
                   </p>
                   <div className="mt-auto flex items-center text-emerald-400 text-sm font-medium group-hover:translate-x-1 transition-transform">
                     Create Blank Document <ChevronRight size={16} className="ml-1" />
                   </div>
                </button>
              </div>

              {/* Templates Section - Categorized */}
              <div className="w-full max-w-5xl">
                <div className="flex items-center gap-2 mb-4 text-gray-500 text-sm uppercase tracking-wider font-semibold">
                  <Layout size={14} /> <span>Advanced Templates</span>
                </div>
                
                {/* Tabs */}
                <div className="flex space-x-1 bg-gray-900/50 p-1 rounded-xl mb-4 w-fit border border-gray-800">
                  {(['professional', 'academic', 'education', 'personal'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                        activeTab === tab 
                          ? 'bg-gray-800 text-white shadow-sm' 
                          : 'text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 animate-fade-in-up">
                  {TEMPLATES[activeTab].map((t, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setPrompt(t.prompt);
                        handleSubmit();
                      }}
                      className="p-3 bg-gray-900 border border-gray-800 hover:border-gray-600 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-gray-800 transition-all text-left flex flex-col gap-1 group"
                    >
                      <span className="font-medium truncate w-full block group-hover:text-blue-400 transition-colors">{t.label}</span>
                      <span className="text-xs text-gray-500 truncate w-full block opacity-70">Click to generate</span>
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Loading Overlay */}
        {(status === 'generating') && (
          <div className="absolute inset-0 z-50 bg-gray-950/80 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in duration-300">
            <div className="flex flex-col items-center p-8 bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl max-w-sm w-full">
              <Loader2 size={40} className="text-blue-500 animate-spin mb-4" />
              <h3 className="text-xl font-semibold mb-2">
                {currentDoc ? 'Refining Document...' : 'Generating LaTeX...'}
              </h3>
              <p className="text-gray-400 text-sm text-center">
                Using <strong>{theme}</strong> theme.
                <br/>
                {currentDoc ? 'Applying changes...' : 'Structuring document and compiling preview.'}
              </p>
            </div>
          </div>
        )}

        {/* Error Overlay */}
        {status === 'error' && (
          <div className="absolute inset-0 z-50 bg-gray-950/90 flex flex-col items-center justify-center animate-in zoom-in-95 duration-200">
            <div className="bg-red-500/10 border border-red-500/20 p-6 rounded-xl max-w-md text-center">
              <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
              <h3 className="text-xl font-bold text-red-400 mb-2">Operation Failed</h3>
              <p className="text-gray-300 mb-6">{errorMsg}</p>
              <button 
                onClick={() => setStatus(currentDoc ? 'success' : 'idle')} 
                className="px-6 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-white font-medium transition-colors border border-gray-700"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* EDITOR & PREVIEW SPLIT VIEW */}
        {currentDoc && (
          <div className="flex flex-col md:flex-row w-full h-full z-10 animate-in fade-in duration-500">
            {/* Left: Code Editor */}
            <div className="w-full md:w-1/2 h-1/2 md:h-full flex flex-col min-w-0 shadow-xl z-20">
              <LatexEditor 
                code={currentDoc.latex} 
                filename={currentDoc.title?.replace(/\s+/g, '_') || 'document'} 
                onChange={handleEditorChange}
                onCompile={handleManualCompile}
                isCompiling={status === 'compiling'}
                compileStatusText={compileStatus}
              />
            </div>
            
            {/* Right: Preview */}
            <div className="w-full md:w-1/2 h-1/2 md:h-full flex flex-col border-l border-gray-800 bg-gray-200 relative">
               {/* Mobile Resizer Handle (Visual only) */}
               <div className="md:hidden absolute top-0 left-0 right-0 h-1 bg-gray-800 cursor-row-resize z-30"></div>
              <DocumentPreview markdown={currentDoc.markdown} />
            </div>
          </div>
        )}
      </main>

      {/* Footer / Input Area (Only visible when document is active) */}
      {currentDoc && (
        <footer className="flex-none bg-gray-900 border-t border-gray-800 p-4 z-30">
          <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative">
            
            <div className="flex items-center gap-2 mb-2 text-xs text-blue-400 font-medium px-1">
               <Wand2 size={12} />
               <span>AI Assistant: Refine this document</span>
            </div>

            <div className="relative group">
              <div className={`absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl opacity-20 group-hover:opacity-40 transition duration-500 blur ${status === 'generating' ? 'opacity-0' : ''}`}></div>
              <div className="relative flex items-end gap-2 bg-gray-950 rounded-xl p-2 border border-gray-800 focus-within:border-gray-700 transition-colors">
                <textarea
                  ref={textareaRef}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="e.g. 'Add a section about Quantum Mechanics' or 'Make the title bold'"
                  className="w-full bg-transparent text-gray-200 placeholder-gray-500 text-sm p-2 resize-none focus:outline-none max-h-32 min-h-[44px]"
                  rows={1}
                  disabled={status === 'generating'}
                />
                <button
                  type="submit"
                  disabled={!prompt.trim() || status === 'generating'}
                  className={`p-2 rounded-lg mb-0.5 transition-all ${
                    prompt.trim() && status !== 'generating'
                      ? 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-900/20' 
                      : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {status === 'generating' ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
              </div>
            </div>
          </form>
        </footer>
      )}
    </div>
  );
}

// Wrapper for Provider
const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;