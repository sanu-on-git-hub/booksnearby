'use client';

import { useEffect, useRef, useState } from 'react';
import { Ban, Flag, Loader2, Send, ShieldAlert } from 'lucide-react';
import { submitReportAction } from '@/app/books/[id]/actions';
import {
  sendMessageAction,
  toggleBlockConversationAction,
} from '@/app/messages/actions';
import { createClient } from '@/lib/supabase/client';

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

interface ChatWindowProps {
  conversationId: string;
  currentUserId: string;
  otherUserId: string;
  otherUserName: string;
  initialMessages: ChatMessage[];
  initialBlocked: boolean;
  blockedByMe: boolean;
  isConfigured: boolean;
}

const QUICK_REPLIES = [
  'Hi, is this book still available?',
  'Which edition/year is this copy?',
  'Can we meet near a campus gate or metro station?',
];

export function ChatWindow({
  conversationId,
  currentUserId,
  otherUserId,
  otherUserName,
  initialMessages,
  initialBlocked,
  blockedByMe,
  isConfigured,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [isBlocked, setIsBlocked] = useState(initialBlocked);
  const [iBlocked, setIBlocked] = useState(blockedByMe);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!isConfigured) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming],
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [conversationId, isConfigured]);

  async function handleSend(textToSend?: string) {
    const body = (textToSend ?? input).trim();
    if (!body || isBlocked) return;

    setError(null);
    setSending(true);
    const res = await sendMessageAction(conversationId, body);
    setSending(false);

    if (!res.ok || !res.message) {
      setError(res.error ?? 'Failed to send message.');
      return;
    }

    const saved = res.message as ChatMessage;
    setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
    if (!textToSend) setInput('');
  }

  async function handleToggleBlock() {
    setError(null);
    const next = !isBlocked;
    const res = await toggleBlockConversationAction(conversationId, next);
    if (!res.ok) {
      setError(res.error ?? 'Could not update block status.');
      return;
    }
    setIsBlocked(next);
    setIBlocked(next);
    setNotice(next ? `You blocked ${otherUserName}.` : `You unblocked ${otherUserName}.`);
  }

  async function handleReportUser() {
    const res = await submitReportAction({
      targetType: 'user',
      targetId: otherUserId,
      reason: 'Suspicious or abusive chat behavior',
      details: `Reported from conversation ${conversationId}`,
    });
    if (!res.ok) {
      setError(res.error ?? 'Could not report user.');
      return;
    }
    setNotice('User reported to BooksNearbyMe moderators.');
  }

  return (
    <div className="flex h-[560px] flex-col overflow-hidden rounded-2xl border border-border bg-surface">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-background px-4 py-3">
        <div>
          <p className="text-sm font-bold text-navy">{otherUserName}</p>
          <p className="text-[11px] text-muted">In-app reader chat</p>
        </div>
        <div className="flex items-center gap-2">
          {(!isBlocked || iBlocked) && (
            <button
              type="button"
              onClick={handleToggleBlock}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-navy hover:border-red-300 hover:text-red-600"
            >
              <Ban className="h-3.5 w-3.5" />
              {isBlocked ? 'Unblock' : 'Block'}
            </button>
          )}
          <button
            type="button"
            onClick={handleReportUser}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted hover:text-red-600"
          >
            <Flag className="h-3.5 w-3.5" />
            Report
          </button>
        </div>
      </div>

      {/* Safety Banner */}
      <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50/80 px-4 py-2 text-[11px] text-amber-900">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
        <span>
          Meet in a public campus spot or metro station. Never pay advances or share OTPs before
          inspecting the book.
        </span>
      </div>

      {/* Messages List */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-xs text-muted">
            <p>Start the conversation using a quick reply below or type your own message.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const mine = msg.sender_id === currentUserId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                    mine
                      ? 'rounded-br-sm bg-primary text-white'
                      : 'rounded-bl-sm border border-border bg-background text-navy'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                </div>
                <span className="mt-1 text-[10px] text-muted">
                  {new Date(msg.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Notices / Errors */}
      {(error || notice) && (
        <div className="border-t border-border bg-slate-50 px-4 py-2 text-xs text-navy">
          {error ? <span className="text-red-700">{error}</span> : <span>{notice}</span>}
        </div>
      )}

      {/* Quick Replies */}
      {!isBlocked && messages.length < 3 && (
        <div className="flex flex-wrap gap-1.5 border-t border-border bg-background px-4 py-2">
          {QUICK_REPLIES.map((reply) => (
            <button
              key={reply}
              type="button"
              disabled={sending}
              onClick={() => handleSend(reply)}
              className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-medium text-navy-soft transition-colors hover:border-primary hover:text-primary"
            >
              {reply}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      {isBlocked ? (
        <div className="border-t border-border bg-slate-100 px-4 py-3 text-center text-xs font-medium text-muted">
          Messaging is disabled because this conversation is blocked.
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex items-center gap-2 border-t border-border bg-background p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Write a message..."
            maxLength={2000}
            className="h-10 flex-1 rounded-xl border border-border bg-surface px-3.5 text-sm text-navy focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </button>
        </form>
      )}
    </div>
  );
}
