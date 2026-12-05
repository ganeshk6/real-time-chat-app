
import { useEffect, useRef, useState } from "react";
import {
    Paperclip,
    Smile,
    Send,
    Image,
    X,
} from "lucide-react";
import { socket } from "../../socket/socket";
const MessageInput = ({ onSend, isSending = false, conversationId }) => {
    const [message, setMessage] = useState("");
    const [showAttachments, setShowAttachments] = useState(false);

    const typingTimeoutRef = useRef(null);
    const isTypingRef = useRef(false);

    const handleTyping = (value) => {
        if (!conversationId || !socket.connected) return;

        if (value.trim()) {
            if (!isTypingRef.current) {
                socket.emit("typing:start", { conversationId });
                isTypingRef.current = true;
            }

            clearTimeout(typingTimeoutRef.current);

            typingTimeoutRef.current = setTimeout(() => {
                socket.emit("typing:stop", { conversationId });
                isTypingRef.current = false;
            }, 1500);
        } else {
            clearTimeout(typingTimeoutRef.current);

            if (isTypingRef.current) {
                socket.emit("typing:stop", { conversationId });
                isTypingRef.current = false;
            }
        }
    };

    useEffect(() => {
        return () => {
            clearTimeout(typingTimeoutRef.current);

            if (isTypingRef.current && socket.connected) {
                socket.emit("typing:stop", { conversationId });
            }
        };
    }, [conversationId]);

    const handleSend = async () => {
        const trimmedMessage = message.trim();

        if (!trimmedMessage || isSending) return;

        // Stop typing indicator immediately
        clearTimeout(typingTimeoutRef.current);

        if (isTypingRef.current && socket.connected) {
            socket.emit("typing:stop", { conversationId });
        }

        isTypingRef.current = false;

        try {
            await onSend?.(trimmedMessage);
            setMessage("");
        } catch (error) {
            console.error("Message sending failed:", error);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="relative px-3 py-3 sm:px-5 sm:py-4">
            {showAttachments && (
                <div className="absolute bottom-full left-4 z-20 mb-2 flex gap-2 rounded-xl border border-white/10 bg-[#1B293D] p-2 shadow-xl">
                    <button
                        type="button"
                        title="Attach image"
                        onClick={() => setShowAttachments(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-white/10"
                    >
                        <Image size={17} className="text-blue-400" />
                        Image
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowAttachments(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-white/10"
                    >
                        <Paperclip size={17} className="text-violet-400" />
                        File
                    </button>
                </div>
            )}

            <div className="mx-auto flex max-w-4xl items-end gap-2 rounded-2xl border border-white/[0.08] bg-[#182438] p-2 transition focus-within:border-blue-500/40 focus-within:ring-2 focus-within:ring-blue-500/10 sm:gap-3 sm:p-3">
                <button
                    type="button"
                    title="Attachments"
                    onClick={() => setShowAttachments(!showAttachments)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                    {showAttachments ? (
                        <X size={19} />
                    ) : (
                        <Paperclip size={19} />
                    )}
                </button>

                <textarea
                    rows={1}
                    value={message}
                    onChange={(e) => {
                        setMessage(e.target.value);
                        handleTyping(e.target.value);
                    }}
                    onKeyDown={handleKeyDown}
                    onInput={(e) => {
                        e.currentTarget.style.height = "auto";
                        e.currentTarget.style.height =
                            `${Math.min(e.currentTarget.scrollHeight, 120)}px`;
                    }}
                    placeholder="Type a message..."
                    disabled={isSending}
                    className="max-h-[120px] min-h-[36px] flex-1 resize-none bg-transparent py-2 text-sm leading-5 text-white outline-none placeholder:text-slate-500"
                />

                <button
                    type="button"
                    title="Emoji"
                    onClick={() => setMessage((prev) => prev + " 😊")}
                    className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-yellow-400 sm:flex"
                >
                    <Smile size={19} />
                </button>

                <button
                    type="button"
                    onClick={handleSend}
                    disabled={!message.trim() || isSending}
                    title="Send message"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                >
                    {isSending ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    ) : (
                        <Send size={17} />
                    )}
                </button>
            </div>

            <p className="mt-2 hidden text-center text-[10px] text-slate-600 sm:block">
                Press Enter to send · Shift + Enter for a new line
            </p>
        </div>
    );
};

export default MessageInput;
