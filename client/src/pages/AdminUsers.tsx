import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { isAxiosError } from "axios";
import { BadgeCheck, Loader2, Search, ShieldCheck, UserRound } from "lucide-react";
import { useAuth, useUser } from "@clerk/clerk-react";
import api from "../configs/axios";
import VerifiedBadge from "../components/VerifiedBadge";
import toast from "react-hot-toast";

type AdminUser = {
    id: string;
    name: string;
    email: string;
    image: string;
    isVerified: boolean;
    createdAt: string;
};

type AdminAccess = "loading" | "allowed" | "denied" | "error";

const getErrorMessage = (error: unknown, fallback: string) => {
    if (isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message || error.message || fallback;
    }
    return error instanceof Error ? error.message : fallback;
};

const AdminUsers = () => {
    const { user, isLoaded } = useUser();
    const { getToken } = useAuth();
    const [access, setAccess] = useState<AdminAccess>("loading");
    const [accessError, setAccessError] = useState("");
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [query, setQuery] = useState("");
    const [searching, setSearching] = useState(false);
    const [pendingUserId, setPendingUserId] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        if (!isLoaded) return;
        if (!user) {
            setAccess("denied");
            return;
        }

        const initialize = async () => {
            try {
                const token = await getToken();
                const config = { headers: token ? { Authorization: `Bearer ${token}` } : {} };
                const { data: accessData } = await api.get("/api/admin/access", config);
                if (!accessData.isAdmin) {
                    if (!cancelled) setAccess("denied");
                    return;
                }

                const { data } = await api.get("/api/admin/users", config);
                if (!cancelled) {
                    setUsers(data.users);
                    setAccess("allowed");
                }
            } catch (error: unknown) {
                if (!cancelled) {
                    setAccess("error");
                    setAccessError(getErrorMessage(error, "Unable to load admin access"));
                }
            }
        };

        void initialize();
        return () => {
            cancelled = true;
        };
    }, [getToken, isLoaded, user]);

    const searchUsers = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSearching(true);
        try {
            const token = await getToken();
            const { data } = await api.get("/api/admin/users", {
                params: { search: query.trim() },
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            setUsers(data.users);
        } catch (error: unknown) {
            toast.error(getErrorMessage(error, "Unable to search users"));
        } finally {
            setSearching(false);
        }
    };

    const setVerification = async (target: AdminUser) => {
        setPendingUserId(target.id);
        try {
            const token = await getToken();
            const { data } = await api.patch(`/api/admin/users/${encodeURIComponent(target.id)}/verification`, {
                isVerified: !target.isVerified,
            }, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            setUsers((current) => current.map((userItem) => (
                userItem.id === target.id ? data.user : userItem
            )));
            toast.success(data.user.isVerified ? "Blue tick granted" : "Blue tick removed");
        } catch (error: unknown) {
            toast.error(getErrorMessage(error, "Unable to update verification"));
        } finally {
            setPendingUserId(null);
        }
    };

    if (!isLoaded || access === "loading") {
        return <div className="flex min-h-[60vh] items-center justify-center text-indigo-400"><Loader2 className="size-7 animate-spin" /></div>;
    }

    if (access === "denied") {
        return (
            <section className="mx-auto my-16 max-w-xl rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center text-white">
                <ShieldCheck className="mx-auto size-10 text-gray-500" />
                <h1 className="mt-4 text-2xl font-semibold">Admin access required</h1>
                <p className="mt-2 text-sm text-gray-400">Only authorized administrators can manage creator verification.</p>
            </section>
        );
    }

    if (access === "error") {
        return <p className="mx-auto my-16 max-w-xl text-center text-sm text-red-300">{accessError}</p>;
    }

    return (
        <section className="min-h-[70vh] p-6 text-white md:p-12">
            <div className="mx-auto max-w-5xl">
                <div className="mb-8 flex items-start gap-4">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600/15 text-indigo-300">
                        <ShieldCheck className="size-6" />
                    </span>
                    <div>
                        <p className="text-xs uppercase tracking-[0.18em] text-indigo-300">Admin tools</p>
                        <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">Creator verification</h1>
                        <p className="mt-2 text-sm text-gray-400">Grant or remove the blue verified badge for user accounts.</p>
                    </div>
                </div>

                <form onSubmit={searchUsers} className="mb-5 flex gap-2">
                    <label className="sr-only" htmlFor="admin-user-search">Search users by name or email</label>
                    <input
                        id="admin-user-search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search users by name or email"
                        className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-indigo-500"
                    />
                    <button
                        type="submit"
                        disabled={searching}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
                    >
                        {searching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                        <span className="hidden sm:inline">Search</span>
                    </button>
                </form>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                    {users.length ? users.map((adminUser) => (
                        <article key={adminUser.id} className="flex flex-col gap-4 border-b border-white/10 p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                            <div className="flex min-w-0 items-center gap-3">
                                {adminUser.image ? (
                                    <img src={adminUser.image} alt="" className="size-11 shrink-0 rounded-full object-cover" />
                                ) : (
                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-gray-400">
                                        <UserRound className="size-5" />
                                    </span>
                                )}
                                <div className="min-w-0">
                                    <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                                        <span className="truncate">{adminUser.name || "UGC.ai creator"}</span>
                                        <VerifiedBadge isVerified={adminUser.isVerified} />
                                    </p>
                                    <p className="truncate text-xs text-gray-500">{adminUser.email || adminUser.id}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => void setVerification(adminUser)}
                                disabled={pendingUserId === adminUser.id}
                                aria-pressed={adminUser.isVerified}
                                className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition disabled:cursor-wait disabled:opacity-60 ${adminUser.isVerified ? "border border-white/15 bg-white/5 text-white hover:bg-white/10" : "bg-sky-500 text-white hover:bg-sky-600"}`}
                            >
                                {pendingUserId === adminUser.id ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : adminUser.isVerified ? (
                                    <BadgeCheck className="size-4" />
                                ) : (
                                    <BadgeCheck className="size-4" />
                                )}
                                {adminUser.isVerified ? "Remove blue tick" : "Give blue tick"}
                            </button>
                        </article>
                    )) : (
                        <p className="p-8 text-center text-sm text-gray-500">No users found. Try a different search.</p>
                    )}
                </div>
                <p className="mt-3 text-xs text-gray-500">Showing up to 50 users. Search to find a specific account.</p>
            </div>
        </section>
    );
};

export default AdminUsers;
