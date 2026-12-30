import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, MessageSquare, Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState, InitialsAvatar, SearchField, SkeletonBlock } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type ChatContact = {
  id: string;
  name: string;
  avatar: string | null;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unread: number;
};

export type ChatMessage = { id: string; sender_id: string; message_text: string; created_at: string };

/** Two panes: people on the left, one conversation on the right. Phones show one at a time. */
export function ChatLayout({ list, thread, threadOpen }: { list: ReactNode; thread: ReactNode; threadOpen: boolean }) {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] bg-card md:grid-cols-[20rem_minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)]">
      <aside className={cn("min-h-0 flex-col border-r bg-background md:flex", threadOpen ? "hidden" : "flex")}>{list}</aside>
      <section className={cn("min-h-0 min-w-0 flex-col md:flex", threadOpen ? "flex" : "hidden")}>{thread}</section>
    </div>
  );
}

export function ConversationList({
  title, action, contacts, selectedId, onSelect, search, onSearch, searchPlaceholder, formatDate, loading = false, empty, children,
}: {
  title: string;
  action?: ReactNode;
  contacts: ChatContact[];
  selectedId?: string;
  onSelect: (id: string) => void;
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder: string;
  formatDate: (date: string) => string;
  loading?: boolean;
  empty: ReactNode;
  /** Optional block between the search field and the list. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <>
      <div className="space-y-4 px-5 pb-4 pt-6">
        <div className="flex min-h-9 items-center justify-between gap-3">
          <h1 className="font-display text-xl font-semibold tracking-[-0.02em] text-forest">{title}</h1>
          {action}
        </div>
        <SearchField className="!min-w-0" placeholder={searchPlaceholder} value={search} onChange={(event) => onSearch(event.target.value)} />
      </div>
      {children}
      <div className="min-h-0 flex-1 overflow-y-auto border-t">
        {loading ? (
          <div className="space-y-2 p-3">{[0, 1, 2].map((item) => <SkeletonBlock key={item} className="h-16" />)}</div>
        ) : contacts.length === 0 ? empty : (
          <ul className="divide-y divide-border/70">
            {contacts.map((contact) => {
              const active = contact.id === selectedId;
              return (
                <li key={contact.id}>
                  <button
                    type="button"
                    aria-current={active || undefined}
                    onClick={() => onSelect(contact.id)}
                    className={cn("flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors focus-visible:-outline-offset-2", active ? "bg-card shadow-[inset_3px_0_0_hsl(var(--forest))]" : "hover:bg-leaf/50")}
                  >
                    <InitialsAvatar name={contact.name} src={contact.avatar} className="h-10 w-10" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-forest">{contact.name}</span>
                        {contact.lastMessageAt && <span className="shrink-0 text-xs text-muted-foreground">{formatDate(contact.lastMessageAt)}</span>}
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className={cn("truncate text-[0.8125rem] leading-5", contact.unread > 0 ? "font-medium text-foreground" : "text-muted-foreground")}>
                          {contact.lastMessage || t("chat.noMessagesYet")}
                        </span>
                        {contact.unread > 0 && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-lime px-1.5 text-[0.6875rem] font-semibold text-forest">
                            {contact.unread}<span className="sr-only"> {t("chat.newMessages")}</span>
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

export function ChatThread({
  contact, subtitle, messages, userId, draft, onDraft, onSend, onBack, formatDate, formatTime, loading = false,
}: {
  contact: { name: string; avatar: string | null };
  subtitle?: string;
  messages: ChatMessage[];
  userId?: string;
  draft: string;
  onDraft: (value: string) => void;
  onSend: () => void;
  onBack: () => void;
  formatDate: (date: string) => string;
  formatTime: (date: string) => string;
  loading?: boolean;
}) {
  const { t } = useTranslation();
  const scroller = useRef<HTMLDivElement>(null);

  // Keep the newest message in view without moving the page itself.
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages]);

  return (
    <>
      <header className="flex h-[4.5rem] shrink-0 items-center gap-3 border-b px-4 sm:px-6">
        <Button type="button" variant="ghost" size="icon" className="-ml-2 md:hidden" onClick={onBack} aria-label={t("common.back")}><ArrowLeft /></Button>
        <InitialsAvatar name={contact.name} src={contact.avatar} className="h-10 w-10" />
        <div className="min-w-0">
          <h2 className="truncate text-card-title">{contact.name}</h2>
          {subtitle && <p className="text-meta">{subtitle}</p>}
        </div>
      </header>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        {loading ? (
          <div className="space-y-4">
            <SkeletonBlock className="h-14 w-56" />
            <SkeletonBlock className="ml-auto h-12 w-44" />
            <SkeletonBlock className="h-14 w-48" />
          </div>
        ) : messages.length === 0 ? (
          <EmptyState bare icon={MessageSquare} title={t("chat.noMessagesYet")} description={t("chat.startTheConversation")} className="h-full justify-center" />
        ) : (
          <ol className="mx-auto max-w-3xl">
            {messages.map((message, index) => {
              const own = message.sender_id === userId;
              const previous = messages[index - 1];
              const newDay = !previous || formatDate(previous.created_at) !== formatDate(message.created_at);
              const grouped = !newDay && previous.sender_id === message.sender_id;
              return (
                <li key={message.id} className={grouped ? "mt-1" : "mt-4 first:mt-0"}>
                  {newDay && <p className="mb-4 mt-2 text-center text-xs font-medium text-muted-foreground">{formatDate(message.created_at)}</p>}
                  <div className={cn("flex", own && "justify-end")}>
                    <div className={cn("max-w-[85%] rounded-xl px-4 py-2.5 sm:max-w-[70%]", own ? "rounded-br-[3px] bg-forest text-white" : "rounded-bl-[3px] bg-muted text-foreground")}>
                      <p className="whitespace-pre-wrap break-words text-[0.9375rem] leading-6">{message.message_text}</p>
                      <time dateTime={message.created_at} className={cn("tabular mt-0.5 block text-right text-[0.6875rem] leading-4", own ? "text-white/70" : "text-muted-foreground")}>
                        {formatTime(message.created_at)}
                      </time>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <form
        className="flex shrink-0 items-end gap-2 border-t px-4 py-3 sm:px-6 sm:py-4"
        onSubmit={(event) => { event.preventDefault(); onSend(); }}
      >
        <Textarea
          rows={1}
          aria-label={t("chat.typeMessage")}
          placeholder={t("chat.typeMessage")}
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSend();
            }
          }}
          className="max-h-36 min-h-11 resize-none py-2.5 [field-sizing:content]"
        />
        <Button type="submit" size="icon" className="h-11 w-11 shrink-0" disabled={!draft.trim()} aria-label={t("chat.sendMessage")}><Send /></Button>
      </form>
    </>
  );
}

export function ChatPlaceholder({ title, description }: { title: string; description: string }) {
  return <EmptyState bare icon={MessageSquare} title={title} description={description} className="h-full flex-1 justify-center" />;
}
