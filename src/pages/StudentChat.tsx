import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MessageSquare, Users } from "lucide-react";
import { ExternalLink } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { EmptyState } from "@/components/shell/page";
import { ChatLayout, ChatPlaceholder, ChatThread, ConversationList } from "@/components/chat/Chat";
import { useTranslation } from 'react-i18next';

interface CourseGroup {
  course_id: string;
  course_name: string;
  student_count: number;
  whatsapp_link: string | null;
}

interface Conversation {
  id: string;
  student_id: string;
  teacher_id: string;
  teacher_name: string;
  teacher_avatar: string | null;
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

export default function StudentChat() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [courseGroups, setCourseGroups] = useState<CourseGroup[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (user) {
      fetchCourseGroups();
      fetchConversations();
    }
  }, [user]);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages();
      markMessagesAsRead();
    }
  }, [selectedConversation]);

  const fetchCourseGroups = async () => {
    const { data, error } = await supabase
      .from("course_enrollments")
      .select(`
        course_id,
        courses (
          id,
          title,
          whatsapp_group_link,
          profiles (
            full_name
          )
        )
      `)
      .eq("student_id", user?.id);

    if (error) {
      console.error("Error fetching course groups:", error);
    } else {
      const groups = data?.map((enrollment: any) => ({
        course_id: enrollment.courses.id,
        course_name: enrollment.courses.title,
        student_count: 0,
        whatsapp_link: enrollment.courses.whatsapp_group_link || null,
      })) || [];
      setCourseGroups(groups);
    }
  };

  const fetchConversations = async () => {
    if (!user?.id) return;

    try {
      // Step 1: Get enrolled courses with teacher_id
      const { data: enrollments, error: enrollError } = await supabase
        .from("course_enrollments")
        .select(`
          course_id,
          courses (
            id,
            title,
            teacher_id
          )
        `)
        .eq("student_id", user.id);

      if (enrollError) {
        console.error("Error fetching enrollments:", enrollError);
        setConversations([]);
        return;
      }

      if (!enrollments || enrollments.length === 0) {
        setConversations([]);
        return;
      }

      // Step 2: Get unique teacher IDs
      const teacherIds = [...new Set(
        enrollments
          .map((e: any) => e.courses?.teacher_id)
          .filter(Boolean)
      )];

      if (teacherIds.length === 0) {
        setConversations([]);
        return;
      }

      // Step 3: Fetch teacher profiles separately
      const { data: teacherProfiles, error: teacherError } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", teacherIds);

      if (teacherError) {
        console.error("Error fetching teachers:", teacherError);
        setConversations([]);
        return;
      }

      // Create teachers map
      const teachersMap = new Map<string, { id: string; full_name: string; avatar_url: string | null }>();
      teacherProfiles?.forEach((teacher: any) => {
        teachersMap.set(teacher.id, {
          id: teacher.id,
          full_name: teacher.full_name || 'Teacher',
          avatar_url: teacher.avatar_url
        });
      });

      const teachers = Array.from(teachersMap.values());

      if (teachers.length === 0) {
        setConversations([]);
        return;
      }

      // Step 4: Fetch existing conversations
      const { data: existingConvs } = await supabase
        .from("conversations")
        .select(`
          id,
          student_id,
          teacher_id,
          direct_messages (
            message_text,
            created_at,
            is_read,
            sender_id
          )
        `)
        .eq("student_id", user.id)
        .in("teacher_id", teacherIds);

      // Build conversations list
      const conversationsList: Conversation[] = [];
      const existingTeacherIds = new Set(existingConvs?.map(c => c.teacher_id) || []);

      // Add existing conversations with messages
      existingConvs?.forEach((conv: any) => {
        const teacher = teachersMap.get(conv.teacher_id);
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
          teacher_name: teacher?.full_name || 'Teacher',
          teacher_avatar: teacher?.avatar_url || null,
          last_message: lastMsg?.message_text || null,
          last_message_at: lastMsg?.created_at || null,
          unread_count: unreadCount,
        });
      });

      // Add teachers without existing conversations (so student can start new chat)
      teachers.forEach((teacher) => {
        if (!existingTeacherIds.has(teacher.id)) {
          conversationsList.push({
            id: `new-${teacher.id}`,
            student_id: user.id,
            teacher_id: teacher.id,
            teacher_name: teacher.full_name,
            teacher_avatar: teacher.avatar_url,
            last_message: null,
            last_message_at: null,
            unread_count: 0,
          });
        }
      });

      // Sort: conversations with messages first, then by last message time
      conversationsList.sort((a, b) => {
        if (a.last_message_at && !b.last_message_at) return -1;
        if (!a.last_message_at && b.last_message_at) return 1;
        if (a.last_message_at && b.last_message_at) {
          return new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime();
        }
        return a.teacher_name.localeCompare(b.teacher_name);
      });

      setConversations(conversationsList);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      setConversations([]);
    }
  };

  const fetchMessages = async () => {
    if (!selectedConversation) return;

    // If it's a new conversation (ID starts with 'new-'), don't fetch messages yet
    if (selectedConversation.id.startsWith('new-')) {
      setMessages([]);
      return;
    }

    const { data, error } = await supabase
      .from("direct_messages")
      .select("*")
      .eq("conversation_id", selectedConversation.id)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching messages:", error);
    } else {
      setMessages(data || []);
    }
  };

  const markMessagesAsRead = async () => {
    if (!selectedConversation || selectedConversation.id.startsWith('new-')) return;

    // The recipient marks messages read through a database function
    // (only the sender may update a message row directly).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).rpc("mark_conversation_read", { p_conversation_id: selectedConversation.id });

    fetchConversations();
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    let conversationId = selectedConversation.id;

    // If it's a new conversation, create it first
    if (conversationId.startsWith('new-')) {
      const { data: newConv, error: convError } = await supabase
        .from("conversations")
        .insert({
          student_id: user?.id,
          teacher_id: selectedConversation.teacher_id,
        })
        .select()
        .single();

      if (convError) {
        toast.error("Failed to create conversation");
        return;
      }

      conversationId = newConv.id;

      // Update selected conversation with real ID
      setSelectedConversation({
        ...selectedConversation,
        id: conversationId,
      });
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
    const messageDate = new Date(date);
    return messageDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (date: string) => {
    const messageDate = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (messageDate.toDateString() === today.toDateString()) {
      return t('schedule.today');
    } else if (messageDate.toDateString() === yesterday.toDateString()) {
      return t('chat.yesterday');
    } else {
      return messageDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }
  };

  const filteredConversations = conversations.filter((conv) =>
    conv.teacher_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupsWithLink = courseGroups.filter((group) => group.whatsapp_link);

  return (
    <AppShell role="student" width="flush">
      <ChatLayout
        threadOpen={!!selectedConversation}
        list={
          <ConversationList
            title={t('chat.messages')}
            searchPlaceholder={t('common.search')}
            search={searchQuery}
            onSearch={setSearchQuery}
            formatDate={formatDate}
            selectedId={selectedConversation?.id}
            onSelect={(id) => setSelectedConversation(conversations.find((conv) => conv.id === id) || null)}
            contacts={filteredConversations.map((conv) => ({
              id: conv.id, name: conv.teacher_name, avatar: conv.teacher_avatar,
              lastMessage: conv.last_message, lastMessageAt: conv.last_message_at, unread: conv.unread_count,
            }))}
            empty={<EmptyState bare icon={MessageSquare} title={t('chat.noConversationsYet')} />}
          >
            {groupsWithLink.length > 0 && (
              <section aria-labelledby="group-chats" className="border-t px-5 py-4">
                <h2 id="group-chats" className="text-[0.8125rem] font-medium text-muted-foreground">{t('chat.courseGroupChat')}</h2>
                <ul className="mt-1.5">
                  {groupsWithLink.map((group) => (
                    <li key={group.course_id}>
                      <a
                        href={group.whatsapp_link!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="-mx-2 flex items-center gap-2.5 rounded-md px-2 py-2 text-sm font-medium text-forest transition-colors hover:bg-leaf"
                      >
                        <Users className="h-4 w-4 shrink-0 text-eucalyptus" aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{group.course_name}</span>
                        <span className="sr-only">{t('chat.joinGroupChat')}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </ConversationList>
        }
        thread={selectedConversation ? (
          <ChatThread
            contact={{ name: selectedConversation.teacher_name, avatar: selectedConversation.teacher_avatar }}
            subtitle={t('chat.teacher', "Teacher")}
            messages={messages}
            userId={user?.id}
            draft={newMessage}
            onDraft={setNewMessage}
            onSend={handleSendMessage}
            onBack={() => setSelectedConversation(null)}
            formatDate={formatDate}
            formatTime={formatTime}
          />
        ) : (
          <ChatPlaceholder title={t('chat.selectConversation')} description={t('chat.chooseTeacher')} />
        )}
      />
    </AppShell>
  );
}
