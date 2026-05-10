import React, { useState, ReactNode } from 'react';
import { Send, Bot, User, Sparkles, ExternalLink, Loader2 } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: { title?: string; uri?: string }[];
}

const SUGGESTED_QUESTIONS = [
  "What campuses offer TAG for Computer Science?",
  "What are the USCIS rules for international transfer students?",
  "What's the GPA cutoff for UCD CS transfer?",
  "Compare MESA vs EOPS for STEM majors.",
];

// ─── Tiny markdown renderer (headings, bullets, bold, inline code, links) ────
function renderInline(text: string): ReactNode {
  const tokens: ReactNode[] = [];
  const regex = /(\*\*([^*]+)\*\*)|(\[([^\]]+)\]\(([^)]+)\))|(`([^`]+)`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) tokens.push(text.slice(lastIndex, match.index));
    if (match[2]) {
      tokens.push(<strong key={i++}>{match[2]}</strong>);
    } else if (match[3]) {
      tokens.push(
        <a key={i++} href={match[5]} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
          {match[4]}
        </a>,
      );
    } else if (match[7]) {
      tokens.push(<code key={i++} className="bg-gray-100 px-1 rounded text-sm">{match[7]}</code>);
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) tokens.push(text.slice(lastIndex));
  return <>{tokens}</>;
}

function renderMarkdown(md: string): ReactNode {
  const lines = md.split('\n');
  const blocks: ReactNode[] = [];
  let listBuffer: string[] | null = null;

  const flushList = () => {
    if (listBuffer && listBuffer.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="list-disc pl-5 space-y-1 my-2">
          {listBuffer.map((item, idx) => <li key={idx}>{renderInline(item)}</li>)}
        </ul>,
      );
    }
    listBuffer = null;
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    const bulletMatch = /^\s*[-*]\s+(.*)/.exec(line);
    if (bulletMatch) { listBuffer = listBuffer ?? []; listBuffer.push(bulletMatch[1]); continue; }
    flushList();
    if (/^###\s+/.test(line))      blocks.push(<h4 key={blocks.length} className="font-semibold text-sm mt-3 mb-1">{renderInline(line.replace(/^###\s+/, ''))}</h4>);
    else if (/^##\s+/.test(line))  blocks.push(<h3 key={blocks.length} className="font-semibold text-base mt-3 mb-1">{renderInline(line.replace(/^##\s+/, ''))}</h3>);
    else if (/^#\s+/.test(line))   blocks.push(<h2 key={blocks.length} className="font-bold text-lg mt-3 mb-1">{renderInline(line.replace(/^#\s+/, ''))}</h2>);
    else if (line.trim() === '')   { /* paragraph break */ }
    else                            blocks.push(<p key={blocks.length} className="my-1 leading-relaxed">{renderInline(line)}</p>);
  }
  flushList();
  return <>{blocks}</>;
}

export function AIAssistant() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "greeting",
      role: "assistant",
      content: "Hi! I'm your AI Transfer Assistant. I'm here to help you navigate the transfer process from California Community College to UC or CSU. Ask me anything about requirements, deadlines, or the application process!"
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitQuery = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessageText = text.trim();
    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: userMessageText };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ask-counselor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMessageText }),
      });

      if (!res.ok) throw new Error('API failed');

      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-a`, role: 'assistant', content: data.text },
      ]);
    } catch (err) {
      console.error('Fetch error details:', err);
      setError('Connection failed. Is the backend running on port 3000?');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitQuery(input);
  };

  const handleSuggestedQuestion = (question: string) => {
    submitQuery(question);
  };

  return (
    <section id="assistant" className="py-20 px-4 bg-white">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 px-4 py-2 rounded-full mb-4">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm">Live Web · Grounded with Google Search</span>
          </div>
          <h2 className="text-4xl mb-4 text-gray-900">Ask Your Transfer Questions</h2>
          <p className="text-lg text-gray-600">
            Real-time answers about requirements, deadlines, and applications — sourced from official UC, CSU, and USCIS websites.
          </p>
        </div>

        <div className="bg-gray-50 rounded-2xl border border-gray-200 overflow-hidden">
          <div className="h-[28rem] overflow-y-auto p-6 space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${message.role === 'user' ? 'bg-blue-600' : 'bg-purple-600'}`}>
                  {message.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
                </div>
                <div className={`max-w-[80%] p-4 rounded-2xl ${message.role === 'user' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-900'}`}>
                  {message.role === 'assistant'
                    ? <div className="text-sm">{renderMarkdown(message.content)}</div>
                    : <p>{message.content}</p>}

                  {message.sources && message.sources.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <p className="text-xs font-medium text-gray-500 mb-2">Sources:</p>
                      <div className="flex flex-col gap-1">
                        {message.sources.map((source, idx) => (
                          <a key={idx} href={source.uri} target="_blank" rel="noopener noreferrer"
                             className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
                            <span className="text-gray-400">[{idx + 1}]</span>
                            <span className="truncate max-w-md">{source.title || source.uri}</span>
                            <ExternalLink className="w-3 h-3 flex-shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3 flex-row">
                <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white animate-pulse" />
                </div>
                <div className="bg-white border border-gray-200 text-gray-600 p-4 rounded-2xl flex items-center gap-2 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Searching official sources…
                </div>
              </div>
            )}
          </div>

          {messages.length === 1 && !isLoading && (
            <div className="px-6 py-4 border-t border-gray-200 bg-white">
              <p className="text-sm text-gray-600 mb-3">Try asking:</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((question) => (
                  <button key={question} onClick={() => handleSuggestedQuestion(question)} disabled={isLoading}
                          className="text-sm bg-gray-100 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-200 transition-colors">
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="px-4 pt-3 bg-white">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 bg-white">
            <div className="flex gap-2 items-center">
              <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center flex-shrink-0" aria-label="AI assistant">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} disabled={isLoading}
                     placeholder="Ask about transfer requirements, deadlines, programs, or visa rules…"
                     className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100" />
              <button type="submit" disabled={isLoading || !input.trim()}
                      className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:bg-gray-300 disabled:cursor-not-allowed">
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}