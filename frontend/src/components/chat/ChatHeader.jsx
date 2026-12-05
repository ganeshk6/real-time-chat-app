import {
    Search,
    Phone,
    Video,
    MoreVertical,
    Users,
} from "lucide-react";
import { useSelector } from "react-redux";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

const ChatHeader = ({ chat, onOpenDetails }) => {
    const onlineUsers = useSelector(
        (state) => state.presence.onlineUsers
    );

    const typingUsers = useSelector(
        (state) =>
            state.typing.typingUsersByConversation[
                String(chat?.id)
            ] || []
    );

    if (!chat) return null;

    const isOnline =
        !chat.isGroup &&
        onlineUsers.includes(String(chat.userId));

    const activeTypingUsers = typingUsers;

    const isTyping = activeTypingUsers.length > 0;

    const getTypingText = () => {
        if (!chat.isGroup) return "Typing...";

        const names = activeTypingUsers.map(
            (user) => user.userName
        );

        if (names.length === 1) return `${names[0]} is typing...`;

        if (names.length === 2) {
            return `${names[0]} and ${names[1]} are typing...`;
        }

        return `${names[0]} and ${names.length - 1} others are typing...`;
    };

    const avatarUrl = chat.avatarUrl
        ? `${API_URL}${chat.avatarUrl}`
        : null;

    return (
        <header className="flex h-[76px] w-full items-center justify-between gap-2">

            {/* User Profile - Click to open details */}
            <button
                type="button"
                onClick={onOpenDetails}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 text-left transition cursor-pointer"
            >
                {/* Avatar */}
                <div className="relative shrink-0">
                    {avatarUrl ? (
                        <img
                            src={avatarUrl}
                            alt={chat.name}
                            className="h-10 w-10 rounded-full object-cover sm:h-11 sm:w-11"
                        />
                    ) : (
                        <div
                            className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${chat.color} text-sm font-bold text-white sm:h-11 sm:w-11`}
                        >
                            {chat.avatar}
                        </div>
                    )}

                    {!chat.isGroup && (
                        <span
                            className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#101A2B] ${
                                isOnline
                                    ? "bg-emerald-400"
                                    : "bg-gray-500"
                            }`}
                        />
                    )}
                </div>

                {/* Name and Status */}
                <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                        <h2 className="max-w-[150px] truncate text-sm font-semibold text-white sm:max-w-[220px] sm:text-[15px]">
                            {chat.name}
                        </h2>

                        {chat.isGroup && (
                            <Users
                                size={14}
                                className="shrink-0 text-slate-500"
                            />
                        )}
                    </div>

                    <p
                        className={`mt-1 truncate text-[11px] sm:text-xs ${
                            isTyping
                                ? "font-medium text-emerald-400"
                                : "text-slate-400"
                        }`}
                    >
                        {isTyping
                            ? getTypingText()
                            : chat.isGroup
                                ? "Group conversation"
                                : isOnline
                                    ? "Online now"
                                    : "Offline"}
                    </p>
                </div>
            </button>

            {/* Header Actions */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <button
                    type="button"
                    title="Search messages"
                    className="hidden h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white sm:flex"
                >
                    <Search size={18} />
                </button>

                <button
                    type="button"
                    title="Voice call"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white sm:h-10 sm:w-10"
                >
                    <Phone size={17} />
                </button>

                <button
                    type="button"
                    title="Video call"
                    className="hidden h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white sm:flex"
                >
                    <Video size={19} />
                </button>

                <button
                    type="button"
                    title="More options"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                    <MoreVertical size={19} />
                </button>
            </div>
        </header>
    );
};

export default ChatHeader;