
import { useSelector } from "react-redux";

const TypingIndicator = ({ conversationId, currentUserId }) => {
    const typingUsers = useSelector(
        (state) =>
            state.typing.typingUsersByConversation[
                String(conversationId)
            ] || []
    );

    const activeUsers = typingUsers.filter(
        (user) => String(user.userId) !== String(currentUserId)
    );

    if (activeUsers.length === 0) return null;

    const getTypingText = () => {
        if (activeUsers.length === 1) {
            return `${activeUsers[0].userName} is typing...`;
        }

        if (activeUsers.length === 2) {
            return `${activeUsers[0].userName} and ${activeUsers[1].userName} are typing...`;
        }

        return `${activeUsers.length} people are typing...`;
    };

    return (
        <div className="flex items-center gap-2 px-5 py-2 text-xs text-slate-400">
            <div className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400 [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400 [animation-delay:300ms]" />
            </div>

            <span>{getTypingText()}</span>
        </div>
    );
};

export default TypingIndicator;
