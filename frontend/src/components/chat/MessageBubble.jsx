
import { useState } from "react";
import {
    Check,
    CheckCheck,
    Pencil,
    Trash2,
    Save,
    X,
} from "lucide-react";

const MessageBubble = ({
    message,
    isOwn,
    onEditMessage,
    onDeleteMessage,
    isEditing,
    isDeleting,
}) => {
    const [isEditMode, setIsEditMode] = useState(false);
    const [editedContent, setEditedContent] = useState(message.content || "");
    const [showStatusDetails, setShowStatusDetails] = useState(false);
    
    const getStatus = () => {
        const statuses = message.statuses || [];

        if (statuses.length === 0) {
            return "sent";
        }

        // Blue double tick only when all recipients have read
        const allRead = statuses.every(
            (item) => item.status === "read"
        );

        if (allRead) {
            return "read";
        }

        // Grey double tick when all recipients have received
        const allDelivered = statuses.every(
            (item) =>
                item.status === "delivered" ||
                item.status === "read"
        );

        if (allDelivered) {
            return "delivered";
        }

        return "sent";
    };

    const getStatusIcon = () => {
        const status = getStatus();

        if (status === "read") {
            return <CheckCheck size={15} className="text-sky-300" />;
        }

        if (status === "delivered") {
            return <CheckCheck size={15} className="text-slate-400" />;
        }

        return <Check size={15} className="text-slate-400" />;
    };

    const formatTime = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const handleEdit = async () => {
        const trimmedContent = editedContent.trim();

        if (!trimmedContent || trimmedContent === message.content) {
            setIsEditMode(false);
            setEditedContent(message.content || "");
            return;
        }

        try {
            await onEditMessage?.(message.id, trimmedContent);
            setIsEditMode(false);
        } catch (error) {
            console.error("Message edit failed:", error);
        }
    };

    const handleDelete = async () => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this message?"
        );

        if (!confirmed) return;

        try {
            await onDeleteMessage?.(message.id);
        } catch (error) {
            console.error("Message delete failed:", error);
        }
    };

    const handleCancelEdit = () => {
        setEditedContent(message.content || "");
        setIsEditMode(false);
    };

    const canModify = isOwn && !message.isDeleted && message.type === "text";

    return (
        <div
            className={`flex w-full ${
                isOwn ? "justify-end" : "justify-start"
            }`}
        >
            <div
                className={`group relative flex max-w-[85%] flex-col gap-1 rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[75%] sm:px-4 ${
                    isOwn
                        ? "rounded-br-sm bg-gradient-to-br from-blue-600 to-indigo-600 text-white"
                        : "rounded-bl-sm border border-white/[0.05] bg-[#1B293D] text-slate-100"
                }`}
            >
                {/* Message Actions */}
                {canModify && !isEditMode && (
                    <div className="absolute -top-9 right-0 hidden items-center gap-1 rounded-lg border border-white/10 bg-[#1B293D] p-1 shadow-lg group-hover:flex">
                        <button
                            type="button"
                            onClick={() => {
                                setEditedContent(message.content || "");
                                setIsEditMode(true);
                            }}
                            disabled={isEditing || isDeleting}
                            title="Edit message"
                            className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-50"
                        >
                            <Pencil size={14} />
                        </button>

                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={isEditing || isDeleting}
                            title="Delete message"
                            className="rounded p-1.5 text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                )}

                {/* Edit Mode */}
                {isEditMode ? (
                    <div className="flex min-w-[220px] flex-col gap-2">
                        <textarea
                            value={editedContent}
                            onChange={(e) => setEditedContent(e.target.value)}
                            autoFocus
                            rows={3}
                            disabled={isEditing}
                            className="w-full resize-none rounded-lg border border-white/20 bg-black/20 p-2 text-sm text-white outline-none focus:border-blue-300"
                        />

                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                disabled={isEditing}
                                className="rounded-lg p-2 text-slate-300 hover:bg-white/10 disabled:opacity-50"
                                title="Cancel"
                            >
                                <X size={16} />
                            </button>

                            <button
                                type="button"
                                onClick={handleEdit}
                                disabled={!editedContent.trim() || isEditing}
                                className="flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-xs text-white hover:bg-white/25 disabled:opacity-50"
                            >
                                {isEditing ? (
                                    "Saving..."
                                ) : (
                                    <>
                                        <Save size={14} />
                                        Save
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Message Text */}
                        <p
                            className={`whitespace-pre-wrap break-words text-[13px] leading-relaxed sm:text-sm ${
                                message.isDeleted ? "italic opacity-60" : ""
                            }`}
                        >
                            {message.isDeleted
                                ? "This message was deleted"
                                : message.content}
                        </p>

                        {/* Timestamp and Status */}
                        <div
                            className={`flex items-center justify-end gap-1.5 ${
                                isOwn ? "text-blue-100/70" : "text-slate-500"
                            }`}
                        >
                            {message.isEdited && !message.isDeleted && (
                                <span className="text-[10px] italic">Edited</span>
                            )}

                            <span className="text-[10px]">
                                {formatTime(message.createdAt)}
                            </span>

                            {isOwn && (
                                <button
                                    type="button"
                                    onClick={() => setShowStatusDetails((prev) => !prev)}
                                    title="View message status"
                                    className="rounded hover:bg-white/10"
                                >
                                    {getStatusIcon()}
                                </button>
                            )}
                        </div>

                        {/* Message Status Details */}
                        {isOwn && showStatusDetails && (
                            <div className="mt-2 min-w-[220px] rounded-lg border border-white/10 bg-[#111827] p-3">
                                <p className="mb-2 text-xs font-semibold text-white">
                                    Message Info
                                </p>

                                {(message.statuses || []).length > 0 ? (
                                    <div className="flex flex-col gap-3">
                                        {message.statuses.map((item) => (
                                            <div
                                                key={item.id}
                                                className="flex items-center justify-between gap-3"
                                            >
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-300">
                                                        {item.user?.name?.charAt(0)?.toUpperCase() || "U"}
                                                    </div>

                                                    <span className="truncate text-xs text-slate-200">
                                                        {item.user?.name || `User ${item.userId}`}
                                                    </span>
                                                </div>

                                                <span
                                                    className={`shrink-0 text-[10px] ${
                                                        item.status === "read"
                                                            ? "text-sky-400"
                                                            : item.status === "delivered"
                                                            ? "text-slate-300"
                                                            : "text-slate-500"
                                                    }`}
                                                >
                                                    {item.status === "read"
                                                        ? "Read"
                                                        : item.status === "delivered"
                                                        ? "Delivered"
                                                        : "Sent"}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-slate-400">
                                        No recipient status available.
                                    </p>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default MessageBubble;
