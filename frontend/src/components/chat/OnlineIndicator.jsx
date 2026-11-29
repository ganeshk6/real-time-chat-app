
import { useSelector } from "react-redux";

const OnlineIndicator = ({ userId }) => {
    const onlineUsers = useSelector(
        (state) => state.presence.onlineUsers
    );

    const isOnline = onlineUsers.includes(String(userId));

    return (
        <span
            className={`inline-block w-2.5 h-2.5 rounded-full border-2 border-[#111827] ${
                isOnline ? "bg-green-500" : "bg-gray-500"
            }`}
            title={isOnline ? "Online" : "Offline"}
        />
    );
};

export default OnlineIndicator;