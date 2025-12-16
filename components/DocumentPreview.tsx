import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Eye, Printer } from 'lucide-react';

interface DocumentPreviewProps {
  markdown: string;
}

const DocumentPreview: React.FC<DocumentPreviewProps> = ({ markdown }) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 text-gray-900">
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200 shadow-sm z-10 no-print">
        <div className="flex items-center space-x-2 text-gray-700">
          <Eye size={18} className="text-emerald-600" />
          <span className="font-medium text-sm">PDF Preview (Approximation)</span>
        </div>
        <button
          onClick={handlePrint}
          className="p-1.5 text-emerald-700 hover:text-emerald-800 hover:bg-emerald-100 rounded transition-colors text-xs flex items-center gap-1 font-medium"
          title="Print to PDF"
        >
          <Printer size={14} />
          Save as PDF
        </button>
      </div>
      
      {/* Container for the printable content - Simulates A4 Page */}
      <div className="flex-1 overflow-auto bg-gray-200/50 p-4 md:p-8 flex justify-center">
        <div 
          id="print-root" 
          className="bg-white shadow-xl p-12 md:p-16 w-full max-w-[21cm] min-h-[29.7cm] mx-auto text-base leading-relaxed print:p-0 print:shadow-none print:w-full print:max-w-none"
          style={{ boxSizing: 'border-box' }}
        >
          <div className="prose prose-slate max-w-none prose-headings:font-serif prose-p:text-justify prose-img:rounded-lg">
            <ReactMarkdown
              remarkPlugins={[remarkMath]}
              rehypePlugins={[rehypeKatex]}
              components={{
                h1: ({node, ...props}) => <h1 className="text-3xl font-bold mb-6 text-center border-b pb-4 text-gray-900" {...props} />,
                h2: ({node, ...props}) => <h2 className="text-2xl font-semibold mt-8 mb-4 border-b pb-2 text-gray-800" {...props} />,
                h3: ({node, ...props}) => <h3 className="text-xl font-semibold mt-6 mb-3 text-gray-800" {...props} />,
                p: ({node, ...props}) => <p className="mb-4 text-gray-700" {...props} />,
                ul: ({node, ...props}) => <ul className="list-disc pl-5 mb-4 space-y-1 text-gray-700" {...props} />,
                ol: ({node, ...props}) => <ol className="list-decimal pl-5 mb-4 space-y-1 text-gray-700" {...props} />,
                blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-gray-300 pl-4 italic my-4 text-gray-600 bg-gray-50 py-2 pr-2" {...props} />,
                code: ({node, inline, ...props}: any) => 
                  inline 
                    ? <code className="bg-gray-100 px-1 py-0.5 rounded text-sm font-mono text-pink-600" {...props} />
                    : <pre className="bg-gray-100 p-3 rounded overflow-x-auto my-4 text-sm font-mono text-gray-800"><code {...props} /></pre>,
                table: ({node, ...props}) => <div className="overflow-x-auto my-4"><table className="min-w-full divide-y divide-gray-300 border" {...props} /></div>,
                th: ({node, ...props}) => <th className="px-3 py-2 bg-gray-100 font-semibold text-left text-sm" {...props} />,
                td: ({node, ...props}) => <td className="px-3 py-2 border-t text-sm" {...props} />,
              }}
            >
              {markdown}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentPreview;
