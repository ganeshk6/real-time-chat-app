
import { useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";

import MessageBubble from "./MessageBubble";
import DateSeparator from "./DateSeparator";

const getDateLabel = (date) => {
    const today = new Date();
    const yesterday = new Date();

    yesterday.setDate(today.getDate() - 1);

    const isSameDay = (first, second) =>
        first.toDateString() === second.toDateString();

    if (isSameDay(date, today)) return "Today";
    if (isSameDay(date, yesterday)) return "Yesterday";

    return date.toLocaleDateString([], {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

const MessageContainer = ({
    chat,
    messages = [],
    onEditMessage,
    onDeleteMessage,
    isEditing,
    isDeleting,
}) => {
    const messagesEndRef = useRef(null);

    const currentUser = useSelector(
        (state) => state.auth.user
    );

    const formattedMessages = useMemo(() => {
        const result = [];
        let previousDate = null;

        const sortedMessages = [...messages].sort(
            (a, b) =>
                new Date(a.createdAt) - new Date(b.createdAt)
        );

        sortedMessages.forEach((message) => {
            const messageDate = new Date(message.createdAt);

            if (Number.isNaN(messageDate.getTime())) return;

            const dateKey = messageDate.toDateString();

            if (dateKey !== previousDate) {
                result.push({
                    id: `date-${dateKey}`,
                    type: "date",
                    label: getDateLabel(messageDate),
                });

                previousDate = dateKey;
            }

            result.push({
                ...message,
                sender:
                    String(message.senderId) === String(currentUser?.id)
                        ? "me"
                        : "other",
            });
        });

        return result;
    }, [messages, currentUser?.id]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "end",
        });
    }, [chat?.id, messages.length]);

    return (
        <div className="h-full overflow-y-auto px-3 py-5 sm:px-6">
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
                {formattedMessages.map((message) =>
                    message.type === "date" ? (
                        <DateSeparator
                            key={message.id}
                            label={message.label}
                        />
                    ) : (
                        <MessageBubble
                            key={message.id}
                            message={message}
                            isOwn={message.sender === "me"}
                            onEditMessage={onEditMessage}
                            onDeleteMessage={onDeleteMessage}
                            isEditing={isEditing}
                            isDeleting={isDeleting}
                        />
                    )
                )}

                <div ref={messagesEndRef} />
            </div>
        </div>
    );
};

export default MessageContainer;
