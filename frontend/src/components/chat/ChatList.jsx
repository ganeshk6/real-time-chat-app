import { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";

import ChatListItem from "./ChatListItem";

import { fetchConversations } from "../../features/conversations/conversationThunks";

const avatarColors = [
    "from-blue-500 to-indigo-600",
    "from-violet-500 to-purple-600",
    "from-pink-500 to-rose-600",
    "from-emerald-500 to-teal-600",
];

const getInitials = (name = "") => {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join("");
};

const formatTime = (date) => {
    if (!date) return "";

    const messageDate = new Date(date);

    if (Number.isNaN(messageDate.getTime())) return "";

    return messageDate.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
};

const ChatList = ({
    search = "",
    activeTab = "all",
    selectedChat,
    onSelectChat,
}) => {
    const dispatch = useDispatch();
    const { conversations, isLoading, error } = useSelector(
        (state) => state.conversations
    );
    const currentUser = useSelector((state) => state.auth.user);

    useEffect(() => {
        if (currentUser?.id) {
            dispatch(fetchConversations());
        }
    }, [dispatch, currentUser?.id]);

    const formattedChats = useMemo(() => {
        if (!currentUser?.id || !Array.isArray(conversations)) {
            return [];
        }

        return conversations
            .filter(
                (conversation) =>
                    conversation &&
                    typeof conversation === "object" &&
                    conversation.id
            )
            .map((conversation, index) => {
                const members = Array.isArray(conversation.members)
                    ? conversation.members
                    : [];

                const currentMember = members.find(
                    (member) =>
                        String(member.userId) === String(currentUser.id)
                );

                const otherMember = members.find(
                    (member) =>
                        String(member.userId) !== String(currentUser.id)
                );

                const isGroup = conversation.type === "group";

                const displayName = isGroup
                    ? conversation.name || "Unnamed Group"
                    : otherMember?.user?.name || "Unknown User";

                return {
                    ...conversation,

                    userId: isGroup ? null : otherMember?.userId,
                    name: displayName,
                    avatar: getInitials(displayName),
                    avatarUrl: isGroup
                        ? conversation.avatar
                        : otherMember?.user?.avatar,
                    color: avatarColors[index % avatarColors.length],
                    online: false,
                    message: "No messages yet",
                    time: formatTime(conversation.lastMessageAt),
                    unread: 0,
                    isGroup,
                    lastMessageMine: false,
                    isPinned: currentMember?.isPinned || false,
                    isMuted: currentMember?.isMuted || false,
                };
            });
    }, [conversations, currentUser?.id]);

    const filteredChats = formattedChats.filter((chat) => {
        const matchesSearch =
            chat.name.toLowerCase().includes(search.toLowerCase()) ||
            chat.message.toLowerCase().includes(search.toLowerCase());

        const matchesTab =
            activeTab === "all" ||
            (activeTab === "unread" && chat.unread > 0) ||
            (activeTab === "groups" && chat.isGroup);

        return matchesSearch && matchesTab;
    });

    if (isLoading && conversations.length === 0) {
        return (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Loading conversations...
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-5 text-center">
                <p className="text-sm text-red-400">{error}</p>

                <button
                    onClick={() => dispatch(fetchConversations())}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500"
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col">

            {/* List Header */}
            <div className="flex items-center justify-between px-4 pb-3 sm:px-5">
                <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-slate-500">
                    Recent conversations
                </span>

                <span className="text-xs text-slate-500">
                    {filteredChats.length} chats
                </span>
            </div>

            {/* Conversations */}
            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/10 sm:px-3">
                {filteredChats.length > 0 ? (
                    <div className="space-y-1">
                        {filteredChats.map((chat) => (
                            <ChatListItem
                                key={chat.id}
                                chat={chat}
                                isSelected={selectedChat?.id === chat.id}
                                onClick={() => onSelectChat(chat)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex h-full flex-col items-center justify-center px-5 text-center">
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
                            <span className="text-2xl">💬</span>
                        </div>

                        <h3 className="text-sm font-semibold text-white">
                            No conversations found
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                            Try searching with a different name or message.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatList;
