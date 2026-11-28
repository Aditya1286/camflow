import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Bot, Send, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { Sheet } from '../ui/sheet';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  engine?: 'gemini' | 'rule_engine';
}

const QUICK_PROMPTS = [
  'Summarize my overdue tasks & project risks',
  'What should our hackathon sprint priority be?',
  'Give me a quick workspace health snapshot',
];

export function CampusFlowAICopilot({
  open,
  onClose,
  projectId,
}: {
  open: boolean;
  onClose: () => void;
  projectId?: string;
}) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I am **CampusFlow Copilot**. Ask me about your overdue tasks, Risk Radar score, sprint priorities, or project health.',
    },
  ]);

  const askMutation = useMutation({
    mutationFn: async (prompt: string) => {
      const res = await api.post('/ai/assist', { prompt, projectId });
      return res.data.data as { answer: string; engine: 'gemini' | 'rule_engine' };
    },
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-ai`,
          role: 'assistant',
          text: data.answer,
          engine: data.engine,
        },
      ]);
    },
  });

  const sendPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || askMutation.isPending) return;
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, role: 'user', text: trimmed },
    ]);
    setInput('');
    askMutation.mutate(trimmed);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      side="right"
      title="CampusFlow AI Copilot"
      description="Grounded in your live projects, tasks & Risk Radar"
    >
      <div className="flex h-full flex-col justify-between p-4 gap-4">
        <div className="space-y-3 overflow-y-auto pr-1">
          {/* Quick Prompts */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => sendPrompt(q)}
                className="rounded-full border border-[#3E3E3E] bg-[#1E1E1E] px-2.5 py-1 text-[11px] text-[#C0C0C0] hover:border-[#E63946] hover:text-white cursor-pointer transition-colors"
              >
                <Sparkles className="mr-1 inline h-3 w-3 text-[#E63946]" />
                {q}
              </button>
            ))}
          </div>

          {/* Conversation */}
          <div className="space-y-3 pt-2">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-3 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'ml-6 bg-[#E63946]/15 border border-[#E63946]/40 text-white'
                    : 'mr-4 bg-[#1E1E1E] border border-[#363636] text-[#DCDCDC]'
                }`}
              >
                {m.role === 'assistant' && (
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      <Bot className="h-3.5 w-3.5 text-[#E63946]" /> Copilot
                    </span>
                    {m.engine && (
                      <Badge tone={m.engine === 'gemini' ? 'green' : 'silver'}>
                        {m.engine === 'gemini' ? 'Gemini AI' : 'Rule Engine'}
                      </Badge>
                    )}
                  </div>
                )}
                {m.text}
              </div>
            ))}
            {askMutation.isPending && (
              <div className="mr-4 rounded-xl bg-[#1E1E1E] border border-[#363636] p-3 text-xs text-[#8E8E8E] animate-pulse">
                Analyzing your workspace...
              </div>
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex gap-2 border-t border-[#363636] pt-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about risks, tasks, or sprint..."
            className="flex-1 rounded-lg border border-[#3E3E3E] bg-[#1E1E1E] px-3 py-2 text-xs text-[#E5E5E5] focus:border-[#E63946] focus:outline-none"
          />
          <Button type="submit" size="icon" loading={askMutation.isPending}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </Sheet>
  );
}
