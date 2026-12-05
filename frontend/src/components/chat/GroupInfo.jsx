
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    Users,
    ShieldCheck,
    CalendarDays,
    Pencil,
    Camera,
    X,
    Save,
    LoaderCircle,
    UserPlus,
    Search,
    Check,
    UserMinus
} from "lucide-react";

import { updateGroupInfo, addGroupMembers, updateGroupMemberRole, removeGroupMember } from "../../features/conversations/conversationThunks";
import { searchUsers } from "../../features/users/userThunks";
import { clearSearchResults } from "../../features/users/userSlice";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

const getInitials = (name = "") => {
    if (typeof name !== "string" || !name.trim()) return "?";

    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join("");
};

const GroupInfo = ({ chat, onGroupUpdated }) => {
    const dispatch = useDispatch();

    const currentUser = useSelector((state) => state.auth.user);
    const isUpdating = useSelector(
        (state) => state.conversations.isUpdating
    );
    const memberError = useSelector(
        (state) => state.conversations.memberError
    );
    const users = useSelector((state) => state.users.users);
    const isSearching = useSelector((state) => state.users.isSearching);

    const [showEditModal, setShowEditModal] = useState(false);
    const [name, setName] = useState(chat?.name || "");
    const [description, setDescription] = useState(
        chat?.description || ""
    );
    const [avatar, setAvatar] = useState(null);
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState("");

    const [showAddMembers, setShowAddMembers] = useState(false);
    const [searchUser, setSearchUser] = useState("");
    const [selectedUserIds, setSelectedUserIds] = useState([]);

    useEffect(() => {
        setName(chat?.name || "");
        setDescription(chat?.description || "");
    }, [chat?.id, chat?.name, chat?.description]);

    useEffect(() => {
        return () => {
            if (preview) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    if (!chat) return null;

    const members = chat.members || [];

    const currentMember = members.find(
        (member) =>
            String(member.userId) === String(currentUser?.id)
    );

    const isAdmin = currentMember?.role === "admin";

    const groupAvatar = chat.avatarUrl || chat.avatar;

    const groupImage = groupAvatar
        ? groupAvatar.startsWith("http")
            ? groupAvatar
            : `${API_URL}${groupAvatar}`
        : null;

    console.log(chat)

    const createdDate = chat.createdAt
        ? new Date(chat.createdAt).toLocaleDateString("en-US", {
              day: "numeric",
              month: "long",
              year: "numeric",
          })
        : "Unknown";

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size cannot exceed 5 MB.");
            return;
        }

        setError("");
        setAvatar(file);
        setPreview(URL.createObjectURL(file));

        console.log("Selected image:", file);
        console.log("Is File:", file instanceof File);
    };

    const handleEdit = () => {
        setName(chat.name || "");
        setDescription(chat.description || "");
        setAvatar(null);
        setPreview(null);
        setError("");
        setShowEditModal(true);
    };

    const handleUpdate = async (e) => {
        e.preventDefault();

        if (!name.trim()) {
            setError("Group name is required.");
            return;
        }

        try {
            setError("");

            const result = await dispatch(
                updateGroupInfo({
                    conversationId: chat.id,
                    name: name.trim(),
                    description: description.trim(),
                    avatar,
                })
            ).unwrap();

            onGroupUpdated?.(result.group);
            setShowEditModal(false);
            setAvatar(null);
            setPreview(null);
        } catch (err) {
            console.error("Update group failed:", err);
        }
    };

    useEffect(() => {
        if (!showAddMembers || searchUser.trim().length < 2) {
            dispatch(clearSearchResults());
            return;
        }

        const timer = setTimeout(() => {
            dispatch(searchUsers(searchUser.trim()));
        }, 400);

        return () => clearTimeout(timer);
    }, [searchUser, showAddMembers, dispatch]);

    const existingMemberIds = new Set(
        members.map((member) =>
            Number(member.userId ?? member.user?.id)
        )
    );

    const filteredUsers = users.filter(
        (user) => !existingMemberIds.has(Number(user.id))
    );

    const toggleUserSelection = (userId) => {
        setSelectedUserIds((prev) =>
            prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [...prev, userId]
        );
    };

    const handleAddMembers = async () => {
        if (!selectedUserIds.length) return;

        try {
            const result = await dispatch(
                addGroupMembers({
                    conversationId: chat.id,
                    memberIds: selectedUserIds,
                })
            ).unwrap();

            onGroupUpdated?.(result.conversation);

            setShowAddMembers(false);
            setSearchUser("");
            setSelectedUserIds([]);
            dispatch(clearSearchResults());
        } catch (error) {
            console.error("Failed to add members:", error);
        }
    };

    const handleRoleChange = async (memberId, role) => {
        try {

            const result = await dispatch(
                updateGroupMemberRole({
                    conversationId: chat.id,
                    memberId,
                    role,
                })
            ).unwrap();

            const updatedMembers = members.map((member) =>
                Number(member.userId ?? member.user?.id) ===
                Number(result.userId)
                    ? { ...member, role: result.role }
                    : member
            );

            onGroupUpdated?.({
                ...chat,
                members: updatedMembers,
            });

        } catch (error) {
            console.error("Failed to update member role:", error);
        }
    };

    const handleRemoveMember = async (memberId) => {
        const isSelf = String(memberId) === String(currentUser?.id);

        const message = isSelf
            ? "Are you sure you want to leave this group?"
            : "Are you sure you want to remove this member?";

        if (!window.confirm(message)) return;

        try {

            await dispatch(
                removeGroupMember({
                    conversationId: chat.id,
                    memberId,
                })
            ).unwrap();

            if (isSelf) {
                onGroupUpdated?.(null);
                return;
            }

            const updatedMembers = members.filter(
                (member) =>
                    Number(member.userId ?? member.user?.id) !== Number(memberId)
            );

            onGroupUpdated?.({
                ...chat,
                members: updatedMembers,
            });
        } catch (error) {
            console.error("Failed to remove group member:", error);
        }
    };

    return (
        <div className="relative flex h-full flex-col overflow-y-auto bg-[#101A2B] text-white">

            {/* Group Profile */}
            <div className="flex flex-col items-center border-b border-white/[0.06] px-5 py-8">

                <div className="relative">
                    {groupImage ? (
                        <img
                            src={groupImage}
                            alt={chat.name}
                            className="h-28 w-28 rounded-full border-4 border-white/[0.05] object-cover"
                        />
                    ) : (
                        <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-3xl font-bold">
                            {getInitials(chat.name)}
                        </div>
                    )}
                </div>

                <h2 className="mt-4 text-xl font-semibold">
                    {chat.name}
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                    Group · {members.length} members
                </p>

                {chat.description && (
                    <p className="mt-4 max-w-sm text-center text-sm leading-relaxed text-slate-300">
                        {chat.description}
                    </p>
                )}

                {isAdmin && (
                    <button
                        onClick={handleEdit}
                        className="mt-5 flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-400 transition hover:bg-blue-500/20"
                    >
                        <Pencil size={15} />
                        Edit Group
                    </button>
                )}
            </div>

            {/* Group Details */}
            <div className="space-y-4 border-b border-white/[0.06] p-5">

                <div className="flex items-center gap-3">
                    <CalendarDays size={19} className="text-slate-400" />

                    <div>
                        <p className="text-xs text-slate-500">
                            Created on
                        </p>
                        <p className="mt-1 text-sm text-slate-200">
                            {createdDate}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <Users size={19} className="text-slate-400" />

                    <div>
                        <p className="text-xs text-slate-500">
                            Group members
                        </p>
                        <p className="mt-1 text-sm text-slate-200">
                            {members.length} participants
                        </p>
                    </div>
                </div>
            </div>

            {/* Members Header */}
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
                <div>
                    <h3 className="text-sm font-semibold">
                        Members
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        {members.length} participants
                    </p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={() => {
                            setShowAddMembers(true);
                            setError("");
                        }}
                        className="flex items-center gap-2 rounded-lg bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-400 transition hover:bg-blue-500/20"
                    >
                        <UserPlus size={15} />
                        Add Members
                    </button>
                )}
            </div>
            {error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                    {error}
                </div>
            )}
            {memberError && (
                <div className="mx-3 mb-3 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                    {memberError}
                </div>
            )}
            {/* Members List */}
            <div className="space-y-1 px-3 pb-5">
                {members.map((member) => {
                    const user = member.user;

                    const avatarUrl = user?.avatar
                        ? `${API_URL}${user.avatar}`
                        : null;

                    const isCreator =
                        String(chat.createdBy) === String(member.userId);

                    return (
                        <div
                            key={member.id}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-white/[0.04]"
                        >
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt={user?.name}
                                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                                />
                            ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-sm font-semibold">
                                    {getInitials(user?.name)}
                                </div>
                            )}

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-white">
                                    {user?.name || "Unknown User"}

                                    {String(member.userId) === String(currentUser?.id) && (
                                        <span className="ml-1 text-xs text-slate-500">
                                            (You)
                                        </span>
                                    )}
                                </p>

                                <p className="mt-1 truncate text-xs text-slate-500">
                                    {user?.about || "Hey there! I am using Orvexa."}
                                </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                                {isAdmin &&
                                String(member.userId ?? member.user?.id) !== String(currentUser?.id) ? (
                                    <select
                                        value={member.role}
                                        onChange={(e) =>
                                            handleRoleChange(
                                                member.userId ?? member.user?.id,
                                                e.target.value
                                            )
                                        }
                                        disabled={isUpdating}
                                        className="rounded-lg border border-white/10 bg-[#172337] px-2 py-1.5 text-xs text-slate-300 outline-none transition focus:border-blue-500 disabled:opacity-50"
                                    >
                                        <option value="member">Member</option>
                                        <option value="admin">Admin</option>
                                    </select>
                                ) : (
                                    <span
                                        className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium ${
                                            member.role === "admin"
                                                ? "bg-blue-500/10 text-blue-400"
                                                : "bg-white/[0.05] text-slate-400"
                                        }`}
                                    >
                                        {member.role === "admin" && <ShieldCheck size={12} />}

                                        {isCreator
                                            ? "Creator"
                                            : member.role === "admin"
                                                ? "Admin"
                                                : "Member"}
                                    </span>
                                )}

                                {(
                                    (isAdmin &&
                                        String(member.userId ?? member.user?.id) !== String(currentUser?.id)) ||
                                    String(member.userId ?? member.user?.id) === String(currentUser?.id)
                                ) && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleRemoveMember(member.userId ?? member.user?.id)
                                        }
                                        disabled={isUpdating}
                                        title={
                                            String(member.userId ?? member.user?.id) === String(currentUser?.id)
                                                ? "Leave group"
                                                : "Remove member"
                                        }
                                        className="rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                                    >
                                        <UserMinus size={16} />
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Edit Group Modal */}
            {showEditModal && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">

                    <form
                        onSubmit={handleUpdate}
                        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#172337] p-5 shadow-2xl"
                    >
                        <div className="mb-6 flex items-center justify-between">
                            <h3 className="text-lg font-semibold">
                                Edit Group
                            </h3>

                            <button
                                type="button"
                                onClick={() => setShowEditModal(false)}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        {/* Group Image */}
                        <div className="mb-6 flex justify-center">
                            <label className="group relative cursor-pointer">
                                {preview ? (
                                    <img
                                        src={preview}
                                        alt="Group preview"
                                        className="h-24 w-24 rounded-full object-cover"
                                    />
                                ) : groupImage ? (
                                    <img
                                        src={groupImage}
                                        alt="Group"
                                        className="h-24 w-24 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-2xl font-bold">
                                        {getInitials(name)}
                                    </div>
                                )}

                                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition group-hover:opacity-100">
                                    <Camera size={23} />
                                </div>

                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className="hidden"
                                />
                            </label>
                        </div>

                        {/* Group Name */}
                        <div className="mb-4">
                            <label className="mb-2 block text-sm text-slate-300">
                                Group Name
                            </label>

                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                maxLength={100}
                                placeholder="Enter group name"
                                className="w-full rounded-xl border border-white/10 bg-[#101A2B] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
                            />
                        </div>

                        {/* Description */}
                        <div className="mb-4">
                            <label className="mb-2 block text-sm text-slate-300">
                                Description
                            </label>

                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                maxLength={1000}
                                rows={3}
                                placeholder="Enter group description"
                                className="w-full resize-none rounded-xl border border-white/10 bg-[#101A2B] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
                            />
                        </div>

                        {/* Actions */}
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setShowEditModal(false)}
                                disabled={isUpdating}
                                className="rounded-xl px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={isUpdating}
                                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isUpdating ? (
                                    <>
                                        <LoaderCircle size={16} className="animate-spin" />
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Save size={16} />
                                        Save Changes
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {showAddMembers && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
                    <div className="flex max-h-[85%] w-full max-w-md flex-col rounded-2xl border border-white/10 bg-[#172337] p-5 shadow-2xl">

                        {/* Header */}
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold">
                                    Add Members
                                </h3>
                                <p className="mt-1 text-xs text-slate-400">
                                    Search and select users to add
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setShowAddMembers(false);
                                    setSelectedUserIds([]);
                                    setSearchUser("");
                                    dispatch(clearSearchResults());
                                }}
                                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        {/* Search */}
                        <div className="relative mb-4">
                            <Search
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                            />

                            <input
                                type="text"
                                value={searchUser}
                                onChange={(e) => setSearchUser(e.target.value)}
                                placeholder="Search by name or email..."
                                className="w-full rounded-xl border border-white/10 bg-[#101A2B] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* Selected count */}
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-xs text-slate-400">
                                Search results
                            </span>

                            <span className="text-xs text-blue-400">
                                {selectedUserIds.length} selected
                            </span>
                        </div>

                        {/* User List */}
                        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">

                            {isSearching ? (
                                <div className="flex justify-center py-8">
                                    <LoaderCircle
                                        size={24}
                                        className="animate-spin text-blue-400"
                                    />
                                </div>
                            ) : searchUser.trim().length < 2 ? (
                                <p className="py-8 text-center text-sm text-slate-500">
                                    Enter at least 2 characters to search.
                                </p>
                            ) : filteredUsers.length === 0 ? (
                                <p className="py-8 text-center text-sm text-slate-500">
                                    No available users found.
                                </p>
                            ) : (
                                filteredUsers.map((user) => {
                                    const isSelected = selectedUserIds.includes(
                                        user.id
                                    );

                                    const avatarUrl = user.avatar
                                        ? `${API_URL}${user.avatar}`
                                        : null;

                                    return (
                                        <button
                                            key={user.id}
                                            type="button"
                                            onClick={() =>
                                                toggleUserSelection(user.id)
                                            }
                                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                                                isSelected
                                                    ? "bg-blue-500/10"
                                                    : "hover:bg-white/[0.04]"
                                            }`}
                                        >
                                            {avatarUrl ? (
                                                <img
                                                    src={avatarUrl}
                                                    alt={user.name}
                                                    className="h-10 w-10 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-sm font-semibold">
                                                    {getInitials(user.name)}
                                                </div>
                                            )}

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium text-white">
                                                    {user.name}
                                                </p>
                                                <p className="truncate text-xs text-slate-500">
                                                    {user.email}
                                                </p>
                                            </div>

                                            <div
                                                className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                                                    isSelected
                                                        ? "border-blue-500 bg-blue-500 text-white"
                                                        : "border-white/20"
                                                }`}
                                            >
                                                {isSelected && <Check size={14} />}
                                            </div>
                                        </button>
                                    );
                                })
                            )}
                        </div>

                        {/* Footer */}
                        <div className="mt-5 flex justify-end gap-3 border-t border-white/10 pt-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowAddMembers(false);
                                    setSelectedUserIds([]);
                                    setSearchUser("");
                                    dispatch(clearSearchResults());
                                }}
                                disabled={isUpdating}
                                className="rounded-xl px-4 py-2.5 text-sm text-slate-300 hover:bg-white/10"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleAddMembers}
                                disabled={
                                    !selectedUserIds.length || isUpdating
                                }
                                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isUpdating ? (
                                    <>
                                        <LoaderCircle
                                            size={16}
                                            className="animate-spin"
                                        />
                                        Adding...
                                    </>
                                ) : (
                                    <>
                                        <UserPlus size={16} />
                                        Add ({selectedUserIds.length})
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GroupInfo;
