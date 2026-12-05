import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { X } from "lucide-react";

import ChatSidebar from "./ChatSidebar";
import ChatWindow from "../components/chat/ChatWindow";
import GroupInfo from "../components/chat/GroupInfo";

const ChatLayout = () => {
    const [selectedChat, setSelectedChat] = useState(null);
    const [showDetails, setShowDetails] = useState(false);

    const conversations = useSelector(
        (state) => state.conversations.conversations
    );

    const getInitials = (name = "") => {
        if (!name || typeof name !== "string") {
            return "?";
        }

        return name
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((word) => word[0].toUpperCase())
            .join("");
    };

    const getAvatarUrl = (conversation, previousUrl = null) => {
        const avatarUrl = conversation?.avatarUrl;

        if (
            typeof avatarUrl === "string" &&
            (avatarUrl.startsWith("/") || avatarUrl.startsWith("http"))
        ) {
            return avatarUrl;
        }

        const avatar = conversation?.avatar;

        if (
            typeof avatar === "string" &&
            (avatar.startsWith("/") || avatar.startsWith("http"))
        ) {
            return avatar;
        }

        return previousUrl;
    };
    useEffect(() => {
        if (!selectedChat?.id) return;

        const updatedConversation = conversations.find(
            (conversation) =>
                String(conversation?.id) === String(selectedChat.id)
        );

        if (updatedConversation) {
            setSelectedChat((prev) => ({
                ...prev,
                ...updatedConversation,
                avatar: getInitials(
                    updatedConversation.name || prev.name || "Group"
                ),
                avatarUrl: getAvatarUrl(
                    updatedConversation,
                    prev.avatarUrl
                ),
                isGroup: updatedConversation.type === "group",
            }));
        }
    }, [conversations, selectedChat?.id]);

    const handleSelectChat = (chat) => {
        setSelectedChat(chat);
        setShowDetails(false);
    };

    const handleBack = () => {
        setSelectedChat(null);
        setShowDetails(false);
    };

    const handleGroupUpdated = (updatedGroup) => {
        if (!updatedGroup) {
            setSelectedChat(null);
            setShowDetails(false);
            return;
        }

        setSelectedChat((prev) => {
            if (!prev) return prev;

            return {
                ...prev,
                ...updatedGroup,
                avatar: getInitials(
                    updatedGroup.name || prev.name || "Group"
                ),
                avatarUrl: getAvatarUrl(
                    updatedGroup,
                    prev.avatarUrl
                ),
                isGroup: true,
            };
        });
    };

    return (
        <main className="h-dvh w-full overflow-hidden bg-[#080D19] p-0">
            <div className="mx-auto flex h-full w-full max-w-[1800px] overflow-hidden rounded-none bg-[#0E1626] shadow-2xl">

                {/* Sidebar */}
                <aside
                    className={`
                        h-full w-full shrink-0 border-r border-white/10
                        md:w-[320px] lg:w-[360px] xl:w-[390px]
                        ${selectedChat ? "hidden md:flex" : "flex"}
                    `}
                >
                    <ChatSidebar
                        selectedChat={selectedChat}
                        onSelectChat={handleSelectChat}
                    />
                </aside>

                {/* Chat Window */}
                <section
                    className={`
                        h-full min-w-0 flex-1
                        ${selectedChat ? "flex" : "hidden md:flex"}
                        ${showDetails ? "hidden xl:flex" : "flex"}
                    `}
                >
                    <ChatWindow
                        chat={selectedChat}
                        onBack={handleBack}
                        onOpenDetails={() => setShowDetails(true)}
                    />
                </section>

                {/* Details Panel */}
                {selectedChat && showDetails && (
                    <aside className="absolute inset-0 z-30 flex h-full w-full flex-col border-l border-white/10 bg-[#101A2B] xl:relative xl:inset-auto xl:w-[360px] xl:shrink-0">

                        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/[0.06] px-5">
                            <h2 className="text-base font-semibold text-white">
                                {selectedChat.isGroup
                                    ? "Group Info"
                                    : "Contact Info"}
                            </h2>

                            <button
                                onClick={() => setShowDetails(false)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
                                aria-label="Close details"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {selectedChat.isGroup ? (
                            <GroupInfo
                                chat={selectedChat}
                                onGroupUpdated={handleGroupUpdated}
                            />
                        ) : (
                            <div className="flex flex-1 flex-col items-center justify-center px-5 text-center">
                                <p className="text-sm text-slate-400">
                                    Contact Info coming next...
                                </p>
                            </div>
                        )}

                    </aside>
                )}

            </div>
        </main>
    );
};

export default ChatLayout;
