import { useState, useEffect, useRef } from 'react';
import { Send, Mic, MicOff, Bot, User, RotateCcw, Sparkles } from 'lucide-react';
import type { ChatMessage } from '../types';

const RESPONSES: { patterns: RegExp[]; replies: string[] }[] = [
  { patterns: [/hello|hi |hey|good (morning|afternoon|evening)/i], replies: ["Hello! I'm JARVIS, your study assistant. How can I help?", "Greetings! Ready to optimize your study session."] },
  { patterns: [/pomodoro|timer|focus/i], replies: ["The Pomodoro technique: 25 minutes of deep work, 5 minute break. Highly effective!", "Research shows focused 25-minute blocks improve retention by 40%. Try it!"] },
  { patterns: [/exam|test/i], replies: ["For exam prep, use spaced repetition — review at increasing intervals.", "Active recall beats passive re-reading. Close your notes and write down everything you remember."] },
  { patterns: [/schedule|timetable|class/i], replies: ["Consistency reduces cognitive load. A well-organized schedule is your foundation.", "Check your dashboard for today's schedule."] },
  { patterns: [/note|notes/i], replies: ["Try the Cornell method: main notes, cues, and summary section.", "Good note-taking is an active process — synthesize, don't copy."] },
  { patterns: [/task|todo|deadline/i], replies: ["Break large tasks into smaller steps. The Tasks section helps track progress.", "Eisenhower Matrix: categorize by urgency and importance."] },
  { patterns: [/tired|sleep|rest/i], replies: ["Sleep is critical for memory consolidation. Aim for 7-9 hours.", "A 20-minute nap boosts focus by 34%. Rest is productive."] },
  { patterns: [/motivat|inspire/i], replies: ["Every expert was once a beginner. Consistency builds mastery.", "Small daily improvements compound into extraordinary results."] },
  { patterns: [/stress|anxious|worried/i], replies: ["Try box breathing: inhale 4s, hold 4s, exhale 4s, hold 4s.", "Break overwhelming thoughts into one single next step."] },
  { patterns: [/tip|advice|how to study/i], replies: ["Top tips: 1) Active recall, 2) Spaced repetition, 3) Teach others, 4) Take breaks.", "Best method: spaced repetition + interleaved practice + asking 'why'."] },
  { patterns: [/what can you do|help|commands/i], replies: ["I can help with study tips, exam advice, motivation, and navigation. Ask me anything!"] },
];

function getReply(input: string): string {
  for (const entry of RESPONSES) {
    if (entry.patterns.some(p => p.test(input))) return entry.replies[Math.floor(Math.random() * entry.replies.length)];
  }
  return "Could you be more specific? I'm best at study techniques, scheduling, and exam strategies.";
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { results: { [i: number]: { [i: number]: { transcript: string } }; isFinal: boolean } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const INIT: ChatMessage = {
  id: 'init', role: 'assistant',
  content: "Hello! I'm JARVIS, your AI study assistant. I can help with study techniques, exam tips, motivation, and navigation. How can I assist?",
  timestamp: new Date(),
};

export default function AIChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([INIT]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typing]);

  function sendMessage(text: string = input.trim()) {
    if (!text) return;
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: text, timestamp: new Date() }]);
    setInput('');
    setTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', content: getReply(text), timestamp: new Date() }]);
      setTyping(false);
    }, 800 + Math.random() * 600);
  }

  function toggleVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    if (listening) { recRef.current?.stop(); setListening(false); return; }
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => { setInput(e.results[0][0].transcript); setListening(false); };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  const suggestions = ['Study tips', 'Pomodoro', 'Exam advice', 'Motivation', 'Stress relief'];

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-140px)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 animate-fade-up">
        <div className="section-title mb-0"><Sparkles size={14} /> AI Assistant</div>
        <button onClick={() => setMessages([INIT])} className="btn-ghost text-xs flex items-center gap-2 py-2 px-3">
          <RotateCcw size={12} /> Clear
        </button>
      </div>

      {/* AI Avatar Card */}
      <div className="glass-card p-6 mb-6 animate-fade-up" style={{ animationDelay: '0.1s' }}>
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600/30 to-indigo-600/30 border border-purple-500/20 flex items-center justify-center relative overflow-hidden">
              <Bot size={24} className="text-purple-300 relative z-10" />
              <div className="absolute inset-0 animate-shimmer" />
            </div>
            <div className="absolute -inset-1 rounded-2xl bg-purple-500/10 blur-sm animate-pulse" />
          </div>
          <div className="flex-1">
            <div className="font-medium text-purple-100" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>JARVIS</div>
            <div className="text-xs text-purple-400/60">AI Study Assistant</div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-emerald-400" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Online</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="glass-card flex-1 overflow-y-auto p-6 space-y-4 animate-fade-up" style={{ animationDelay: '0.2s' }}>
        {messages.map((msg, i) => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} stagger-item`} style={{ animationDelay: `${i * 0.05}s` }}>
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center flex-shrink-0 mt-1">
                <Bot size={14} className="text-purple-400" />
              </div>
            )}
            <div className={`max-w-[80%] px-5 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}`}>
              <p className="text-purple-100">{msg.content}</p>
              <div className="text-[10px] text-purple-400/40 mt-2">
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-1" style={{ background: `linear-gradient(135deg, #8B5CF6, #7C3AED)` }}>
                <User size={14} className="text-white" />
              </div>
            )}
          </div>
        ))}
        {typing && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
              <Bot size={14} className="text-purple-400" />
            </div>
            <div className="chat-bubble-ai px-5 py-3 flex items-center gap-1.5">
              <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      <div className="flex gap-2 mt-4 overflow-x-auto pb-1 scrollbar-hide animate-fade-up" style={{ animationDelay: '0.3s' }}>
        {suggestions.map((s, i) => (
          <button key={s} onClick={() => sendMessage(s)} className="tag cursor-pointer whitespace-nowrap stagger-item" style={{ animationDelay: `${i * 0.05}s` }}>
            {s}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="glass-card mt-4 flex items-center gap-3 p-2 animate-fade-up" style={{ animationDelay: '0.4s' }}>
        <button
          onClick={toggleVoice}
          className={`p-3 rounded-xl transition-all flex-shrink-0 ${
            listening
              ? 'bg-pink-500/15 text-pink-400 border border-pink-500/30'
              : 'text-purple-400/60 hover:text-purple-300 hover:bg-purple-500/10'
          }`}
        >
          {listening ? <MicOff size={18} /> : <Mic size={18} />}
        </button>
        <input
          className="flex-1 bg-transparent text-sm text-purple-100 outline-none placeholder-purple-400/40"
          placeholder={listening ? 'Listening...' : 'Ask JARVIS...'}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
        />
        <button onClick={() => sendMessage()} disabled={!input.trim()} className="btn-primary p-3 rounded-xl flex-shrink-0 disabled:opacity-40">
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
