import React, { useRef, useState, useEffect } from 'react';
import { Copy, Download, FileCode, Play, Loader2, Bold, Italic, List, Type, Hash, Code2, Undo, Redo, FolderOpen, Upload } from 'lucide-react';

interface LatexEditorProps {
  code: string;
  filename?: string;
  onChange: (newCode: string) => void;
  onCompile: () => void;
  isCompiling: boolean;
  compileStatusText?: string;
}

const LatexEditor: React.FC<LatexEditorProps> = ({ code, filename = 'document', onChange, onCompile, isCompiling, compileStatusText = 'Compiling...' }) => {
  const [copied, setCopied] = React.useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Undo/Redo History State
  const [history, setHistory] = useState<string[]>([code]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Sync history when code changes externally (e.g. AI generation)
  useEffect(() => {
    if (code !== history[historyIndex]) {
       // If the code is different from current history state, it must be an external update
       // We push this new state to history to preserve linearity
       const newHistory = history.slice(0, historyIndex + 1);
       newHistory.push(code);
       // Limit history size to prevent memory issues
       if (newHistory.length > 50) newHistory.shift();
       
       setHistory(newHistory);
       setHistoryIndex(newHistory.length - 1);
    }
  }, [code]); // Relying on code prop changes

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    // Update parent
    onChange(val);
    
    // Update history
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(val);
    if (newHistory.length > 50) newHistory.shift();
    
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      onChange(history[newIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      onChange(history[newIndex]);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.tex`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (content) {
        onChange(content);
        // Force sync with history immediately
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(content);
        if (newHistory.length > 50) newHistory.shift();
        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
      }
    };
    reader.readAsText(file);
    // Reset value so same file can be selected again
    e.target.value = '';
  };

  // Helper to insert text at cursor position
  const insertSnippet = (startTag: string, endTag: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const selectedText = code.substring(startPos, endPos);
    
    const newText = code.substring(0, startPos) + startTag + selectedText + endTag + code.substring(endPos);
    
    // Trigger change handling manually since we modified programmatically
    onChange(newText);
    
    // Add to history
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newText);
    if (newHistory.length > 50) newHistory.shift();
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);

    // Restore focus and cursor
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = startPos + startTag.length + selectedText.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 border-r border-gray-700 font-sans">
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileImport} 
        className="hidden" 
        accept=".tex,.txt,.sty,.cls" 
      />

      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700 shrink-0">
        <div className="flex items-center space-x-2 text-gray-300">
          <FileCode size={18} className="text-blue-400" />
          <span className="font-medium text-sm">LaTeX Source</span>
        </div>
        <div className="flex space-x-2">
           <button
            onClick={onCompile}
            disabled={isCompiling}
            className={`px-3 py-1.5 rounded transition-all text-xs flex items-center gap-2 font-semibold ${
              isCompiling 
                ? 'bg-gray-700 text-gray-400 cursor-not-allowed' 
                : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-md shadow-emerald-900/20 active:scale-95'
            }`}
            title="Update Preview from Code"
            style={{ minWidth: isCompiling ? '120px' : 'auto', justifyContent: 'center' }}
          >
            {isCompiling ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />}
            {isCompiling ? compileStatusText : 'Run'}
          </button>
          
          <div className="w-px h-6 bg-gray-700 mx-1"></div>

          <button
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
            title="Undo"
          >
            <Undo size={14} />
          </button>
          <button
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
            title="Redo"
          >
            <Redo size={14} />
          </button>

          <div className="w-px h-6 bg-gray-700 mx-1"></div>

          <button
            onClick={handleImportClick}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors text-xs flex items-center gap-1"
            title="Import .tex file"
          >
            <FolderOpen size={14} />
          </button>
          
          <button
            onClick={handleCopy}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors text-xs flex items-center gap-1"
            title="Copy to Clipboard"
          >
            <Copy size={14} />
          </button>
          <button
            onClick={handleDownload}
            className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-900/30 rounded transition-colors text-xs flex items-center gap-1"
            title="Export to .tex file"
          >
            <Download size={14} />
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center space-x-1 px-2 py-1.5 bg-gray-850 border-b border-gray-800 shrink-0 overflow-x-auto">
        <ToolbarButton icon={<Bold size={14} />} label="Bold" onClick={() => insertSnippet('\\textbf{', '}')} />
        <ToolbarButton icon={<Italic size={14} />} label="Italic" onClick={() => insertSnippet('\\textit{', '}')} />
        <div className="w-px h-4 bg-gray-700 mx-1"></div>
        <ToolbarButton icon={<Hash size={14} />} label="Section" onClick={() => insertSnippet('\\section{', '}')} />
        <ToolbarButton icon={<span className="font-serif font-bold italic text-xs">h2</span>} label="Subsection" onClick={() => insertSnippet('\\subsection{', '}')} />
        <div className="w-px h-4 bg-gray-700 mx-1"></div>
        <ToolbarButton icon={<List size={14} />} label="Itemize" onClick={() => insertSnippet('\\begin{itemize}\n  \\item ', '\n\\end{itemize}')} />
        <ToolbarButton icon={<span className="font-mono text-xs">1.</span>} label="Enumerate" onClick={() => insertSnippet('\\begin{enumerate}\n  \\item ', '\n\\end{enumerate}')} />
        <div className="w-px h-4 bg-gray-700 mx-1"></div>
        <ToolbarButton icon={<Code2 size={14} />} label="Inline Math" onClick={() => insertSnippet('$', '$')} />
        <ToolbarButton icon={<span className="font-mono text-xs">$$</span>} label="Block Math" onClick={() => insertSnippet('$$', '$$')} />
        <ToolbarButton icon={<Type size={14} />} label="Text" onClick={() => insertSnippet('\\text{', '}')} />
      </div>

      {/* Editor Area */}
      <div className="flex-1 overflow-hidden relative group">
        <textarea
          ref={textareaRef}
          value={code}
          onChange={handleTextareaChange}
          className="w-full h-full p-4 bg-gray-900 text-gray-300 font-mono text-sm resize-none focus:outline-none leading-relaxed border-none outline-none selection:bg-blue-500/30 custom-scrollbar"
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
        />
      </div>
    </div>
  );
};

const ToolbarButton: React.FC<{ icon: React.ReactNode, label: string, onClick: () => void }> = ({ icon, label, onClick }) => (
  <button
    onClick={onClick}
    className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-md transition-colors flex items-center justify-center min-w-[28px]"
    title={label}
  >
    {icon}
  </button>
);

export default LatexEditor;