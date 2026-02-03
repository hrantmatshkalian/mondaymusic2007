import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, Loader2 } from 'lucide-react';
import { Booking, ChatMessage } from '../types';
import { analyzeSchedule } from '../services/geminiService';

interface Props {
  bookings: Booking[];
  currentDate: Date;
}

const AssistantPanel: React.FC<Props> = ({ bookings, currentDate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Ողջույն! Ես Ձեր ստուդիայի AI օգնականն եմ: Ինչպե՞ս կարող եմ օգնել այսօր:', timestamp: new Date() }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    const userMsg: ChatMessage = { role: 'user', text: query, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setQuery('');
    setIsLoading(true);

    const dateStr = currentDate.toISOString().split('T')[0];
    const aiResponse = await analyzeSchedule(dateStr, bookings, userMsg.text);

    const modelMsg: ChatMessage = { role: 'model', text: aiResponse, timestamp: new Date() };
    setMessages(prev => [...prev, modelMsg]);
    setIsLoading(false);
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-gradient-to-r from-purple-600 to-indigo-600 p-4 rounded-full shadow-lg shadow-purple-900/50 hover:scale-105 transition-transform z-40 group"
      >
        <Sparkles className="text-white animate-pulse" />
        <span className="absolute right-full mr-4 bg-slate-800 text-white text-xs px-2 py-1 rounded top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition whitespace-nowrap border border-slate-700">
          AI Օգնական
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-80 sm:w-96 h-[500px] bg-slate-800 border border-slate-600 rounded-2xl shadow-2xl flex flex-col z-40 overflow-hidden animate-slide-up">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-900 to-slate-900 p-4 flex justify-between items-center border-b border-slate-700">
        <div className="flex items-center gap-2">
            <div className="p-1.5 bg-purple-500/20 rounded-lg">
                <Bot size={20} className="text-purple-300" />
            </div>
            <div>
                <h3 className="text-white font-medium text-sm">Studio AI</h3>
                <p className="text-xs text-purple-300">Online</p>
            </div>
        </div>
        <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-900/50">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
              msg.role === 'user' 
                ? 'bg-purple-600 text-white rounded-br-none' 
                : 'bg-slate-700 text-slate-200 rounded-bl-none border border-slate-600'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex justify-start">
                <div className="bg-slate-700 rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin text-purple-400"/>
                    <span className="text-xs text-slate-400">Մտածում է...</span>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 bg-slate-800 border-t border-slate-700 flex gap-2">
        <input 
          type="text" 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Հարցրեք գրաֆիկի մասին..."
          className="flex-1 bg-slate-900 text-white text-sm rounded-lg px-3 py-2 outline-none border border-slate-700 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
        />
        <button 
          type="submit" 
          disabled={isLoading || !query.trim()}
          className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white p-2 rounded-lg transition-colors"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};

export default AssistantPanel;
