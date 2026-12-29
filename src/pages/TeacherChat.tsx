import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { SquarePen } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { EmptyState, InitialsAvatar, SearchField, StatusPill } from "@/components/shell/page";
import { ChatLayout, ChatPlaceholder, ChatThread, ConversationList } from "@/components/chat/Chat";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MessageSquare, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface StudentConversation {
  id: string;
  student_id: string;
  teacher_id: string;
  student_name: string;
  student_avatar: string | null;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
}

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  message_text: string;
  is_read: boolean;
  created_at: string;
}

interface EnrolledStudent {
  id: string;
  full_name: string;
  avatar_url: string | null;
  email: string;
}

export default function TeacherChat() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [conversations, setConversations] = useState<StudentConversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<StudentConversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  
  // New conversation dialog
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const [enrolledStudents, setEnrolledStudents] = useState<EnrolledStudent[]>([]);
  const [studentSearchQuery, setStudentSearchQuery] = useState("");

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  useEffect(() => {
    if (selectedConversation && !selectedConversation.id.startsWith('new-')) {
      fetchMessages();
      markMessagesAsRead();
    } else if (selectedConversation?.id.startsWith('new-')) {
      setMessages([]);
    }
  }, [selectedConversation]);

  // Real-time subscription for new messages
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('teacher-messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
        },
        (payload) => {
          // Refresh conversations and messages
          fetchConversations();
          if (selectedConversation && payload.new.conversation_id === selectedConversation.id) {
            fetchMessages();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, selectedConversation]);

  const fetchConversations = async () => {
    if (!user?.id) return;

    try {
      // Get all enrolled students from teacher's courses
      const { data: courses } = await supabase
        .from("courses")
        .select("id")
        .eq("teacher_id", user.id);

      const courseIds = courses?.map(c => c.id) || [];

      if (courseIds.length === 0) {
        setConversations([]);
        setLoading(false);
        return;
      }

      // Get enrolled students
      const { data: enrollments } = await supabase
        .from("course_enrollments")
        .select(`
          student_id,
          profiles:student_id (
            id,
            full_name,
            avatar_url,
            email
          )
        `)
        .in("course_id", courseIds);

      // Create unique students map
      const studentsMap = new Map<string, EnrolledStudent>();
      enrollments?.forEach((e: any) => {
        if (e.profiles && !studentsMap.has(e.student_id)) {
          studentsMap.set(e.student_id, {
            id: e.profiles.id,
            full_name: e.profiles.full_name || 'Student',
            avatar_url: e.profiles.avatar_url,
            email: e.profiles.email || '',
          });
        }
      });

      setEnrolledStudents(Array.from(studentsMap.values()));

      // Fetch existing conversations
      const { data: existingConvs, error } = await supabase
        .from("conversations")
        .select(`
          id,
          student_id,
          teacher_id,
          updated_at,
          profiles!conversations_student_id_fkey (
            full_name,
            avatar_url
          ),
          direct_messages (
            message_text,
            created_at,
            sender_id,
            is_read
          )
        `)
        .eq("teacher_id", user.id)
        .order("updated_at", { ascending: false });

      if (error) {
        console.error("Error fetching conversations:", error);
        setLoading(false);
        return;
      }

      const conversationsList: StudentConversation[] = [];
      const existingStudentIds = new Set<string>();

      // Add existing conversations
      existingConvs?.forEach((conv: any) => {
        existingStudentIds.add(conv.student_id);
        const messages = conv.direct_messages || [];
        const sortedMessages = [...messages].sort((a: any, b: any) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        const lastMsg = sortedMessages[0];
        const unreadCount = messages.filter(
          (m: any) => !m.is_read && m.sender_id !== user.id
        ).length;

        conversationsList.push({
          id: conv.id,
          student_id: conv.student_id,
          teacher_id: conv.teacher_id,
          student_name: conv.profiles?.full_name || "Unknown Student",
          student_avatar: conv.profiles?.avatar_url || null,
          last_message: lastMsg?.message_text || null,
          last_message_at: lastMsg?.created_at || null,
          unread_count: unreadCount,
        });
      });

      // Sort by last message time, then unread count
      conversationsList.sort((a, b) => {
        if (a.unread_count > 0 && b.unread_count === 0) return -1;
        if (a.unread_count === 0 && b.unread_count > 0) return 1;
        if (a.last_message_at && b.last_message_at) {
          return new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime();
        }
        if (a.last_message_at) return -1;
        if (b.last_message_at) return 1;
        return 0;
      });

      setConversations(conversationsList);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    if (!selectedConversation || selectedConversation.id.startsWith('new-')) return;

    setMessagesLoading(true);
    const { data, error } = await supabase
      .from("direct_messages")
      .select("*")
      .eq("conversation_id", selectedConversation.id)
      .order("created_at", { ascending: true });

    if (!error) {
      setMessages(data || []);
    }
    setMessagesLoading(false);
  };

  const markMessagesAsRead = async () => {
    if (!selectedConversation || selectedConversation.id.startsWith('new-')) return;

    // The recipient marks messages read through a database function
    // (only the sender may update a message row directly).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).rpc("mark_conversation_read", { p_conversation_id: selectedConversation.id });

    // Update local state
    setConversations(prev => prev.map(conv => 
      conv.id === selectedConversation.id ? { ...conv, unread_count: 0 } : conv
    ));
  };

  const handleStartNewChat = (student: EnrolledStudent) => {
    // Check if conversation already exists
    const existing = conversations.find(c => c.student_id === student.id);
    if (existing) {
      setSelectedConversation(existing);
      setShowNewChatDialog(false);
      return;
    }

    // Create temporary conversation
    const newConv: StudentConversation = {
      id: `new-${student.id}`,
      student_id: student.id,
      teacher_id: user?.id || '',
      student_name: student.full_name,
      student_avatar: student.avatar_url,
      last_message: null,
      last_message_at: null,
      unread_count: 0,
    };

    setSelectedConversation(newConv);
    setMessages([]);
    setShowNewChatDialog(false);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    let conversationId = selectedConversation.id;

    // If it's a new conversation, create it first
    if (conversationId.startsWith('new-')) {
      const { data: newConv, error: convError } = await supabase
        .from("conversations")
        .insert({
          student_id: selectedConversation.student_id,
          teacher_id: user?.id,
        })
        .select()
        .single();

      if (convError) {
        toast.error("Failed to create conversation");
        return;
      }

      conversationId = newConv.id;

      // Update selected conversation with real ID
      const updatedConv = { ...selectedConversation, id: conversationId };
      setSelectedConversation(updatedConv);
      
      // Add to conversations list
      setConversations(prev => [updatedConv, ...prev]);
    }

    const { error } = await supabase.from("direct_messages").insert({
      conversation_id: conversationId,
      sender_id: user?.id,
      message_text: newMessage,
    });

    if (error) {
      toast.error("Failed to send message");
    } else {
      setNewMessage("");
      fetchMessages();
      fetchConversations();
    }
  };

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (date: string) => {
    const messageDate = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (messageDate.toDateString() === today.toDateString()) return "Today";
    if (messageDate.toDateString() === yesterday.toDateString()) return "Yesterday";
    return messageDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const filteredConversations = conversations.filter((conv) =>
    conv.student_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredStudents = enrolledStudents.filter(s => 
    s.full_name.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
    s.email.toLowerCase().includes(studentSearchQuery.toLowerCase())
  );

  return (
    <AppShell role="teacher" width="flush">
      <ChatLayout
        threadOpen={!!selectedConversation}
        list={
          <ConversationList
            title={t('chat.messages')}
            action={
              <Button size="sm" onClick={() => setShowNewChatDialog(true)}>
                <SquarePen />
                {t('chat.new', "New message")}
              </Button>
            }
            searchPlaceholder={t('teacher.chat.searchStudents')}
            search={searchQuery}
            onSearch={setSearchQuery}
            formatDate={formatDate}
            loading={loading}
            selectedId={selectedConversation?.id}
            onSelect={(id) => setSelectedConversation(conversations.find((conv) => conv.id === id) || null)}
            contacts={filteredConversations.map((conv) => ({
              id: conv.id, name: conv.student_name, avatar: conv.student_avatar,
              lastMessage: conv.last_message, lastMessageAt: conv.last_message_at, unread: conv.unread_count,
            }))}
            empty={
              <EmptyState
                bare
                icon={MessageSquare}
                title={t('chat.noConversationsYet')}
                action={<Button variant="outline" size="sm" onClick={() => setShowNewChatDialog(true)}>{t('chat.startConversation')}</Button>}
              />
            }
          />
        }
        thread={selectedConversation ? (
          <ChatThread
            contact={{ name: selectedConversation.student_name, avatar: selectedConversation.student_avatar }}
            subtitle={t('teacher.chat.student')}
            messages={messages}
            userId={user?.id}
            draft={newMessage}
            onDraft={setNewMessage}
            onSend={handleSendMessage}
            onBack={() => setSelectedConversation(null)}
            formatDate={formatDate}
            formatTime={formatTime}
            loading={messagesLoading}
          />
        ) : (
          <ChatPlaceholder title={t('teacher.chat.selectConversation')} description={t('teacher.chat.chooseStudent')} />
        )}
      />

      <Dialog open={showNewChatDialog} onOpenChange={setShowNewChatDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('chat.new', "New message")}</DialogTitle>
            <DialogDescription>{t('teacher.chat.chooseStudent')}</DialogDescription>
          </DialogHeader>
          <SearchField
            className="!min-w-0"
            placeholder={t('teacher.chat.searchStudents')}
            value={studentSearchQuery}
            onChange={(event) => setStudentSearchQuery(event.target.value)}
          />
          <div className="-mx-2 max-h-80 overflow-y-auto">
            {filteredStudents.length === 0 ? (
              <EmptyState bare icon={Users} title={t('teacher.students.noStudentsFound')} className="py-8" />
            ) : (
              <ul>
                {filteredStudents.map((student) => (
                  <li key={student.id}>
                    <button
                      type="button"
                      onClick={() => handleStartNewChat(student)}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-leaf/60"
                    >
                      <InitialsAvatar name={student.full_name} src={student.avatar_url} className="h-10 w-10" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-forest">{student.full_name}</span>
                        <span className="block truncate text-meta">{student.email}</span>
                      </span>
                      {conversations.some((conv) => conv.student_id === student.id) && (
                        <StatusPill>{t('chat.open', "Open chat")}</StatusPill>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
