import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { UserCog, KeyRound, ShieldCheck, LogOut, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "../api";
import { useAdminAuth } from "../context/AdminAuthContext";

export default function AdminAccount() {
  const { adminUser, logout, clearLocalSession } = useAdminAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(adminUser);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    adminApi.getMe().then((res) => {
      if (res?.admin) setProfile(res.admin);
    }).catch(() => {});
  }, []);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setErrMsg("");
    if (newPassword !== confirmPassword) {
      setErrMsg("New password and confirmation do not match.");
      return;
    }
    if (newPassword.length < 10) {
      setErrMsg("New password must be at least 10 characters with uppercase, lowercase, digit, and symbol.");
      return;
    }
    try {
      setSaving(true);
      await adminApi.changePassword(currentPassword, newPassword);
      toast.success("Password updated! Please log in with your new password.");
      clearLocalSession();
      navigate("/admin/login");
    } catch (err) {
      setErrMsg(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleInvalidateAllSessions = async () => {
    await logout();
    toast.success("All sessions invalidated.");
    navigate("/admin/login");
  };

  const expStr = profile?.exp ? new Date(profile.exp * 1000).toLocaleString() : "Active";

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <UserCog size={16} className="text-[#00F2FE]" />
          <span className="font-mono2 text-xs uppercase tracking-widest text-[#00F2FE]">
            Security & Profile
          </span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Admin Account Settings
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Manage your administrator credentials and active session security.
        </p>
      </div>

      {/* Profile & Session Card */}
      <div className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#2E9BFF] to-[#00F2FE] flex items-center justify-center font-bold text-black">
              {(profile?.username?.[0] || "A").toUpperCase()}
            </div>
            <div>
              <div className="font-semibold text-white">{profile?.username || "admin"}</div>
              <div className="text-xs text-slate-400">{profile?.email || "No email set"}</div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#00F2FE]/30 bg-[#00F2FE]/10 text-xs font-mono2 text-[#00F2FE]">
            <ShieldCheck size={13} /> {profile?.role || "superadmin"}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-white/10 bg-[#03060C] p-3.5">
            <div className="text-slate-500 font-mono2 uppercase">Token Version</div>
            <div className="text-white font-semibold mt-1">v{profile?.token_version || 1}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#03060C] p-3.5">
            <div className="text-slate-500 font-mono2 uppercase">Session Expires</div>
            <div className="text-white font-semibold mt-1">{expStr}</div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={handleInvalidateAllSessions}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-mono2 text-red-300 hover:bg-red-500/20"
          >
            <LogOut size={14} /> Log Out & Revoke Active Tokens
          </button>
        </div>
      </div>

      {/* Change Password Card */}
      <form onSubmit={handlePasswordChange} className="rounded-2xl border border-[#2E9BFF]/20 bg-[#080E1A] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <KeyRound size={17} className="text-[#00F2FE]" />
          <h2 className="font-display text-lg font-bold text-white">Change Password</h2>
        </div>

        {errMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{errMsg}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white focus:border-[#00F2FE] focus:outline-none"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">New Password</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white focus:border-[#00F2FE] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-mono2 uppercase text-slate-400 mb-1.5">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-[#2E9BFF]/20 bg-[#03060C] px-4 py-2.5 text-sm text-white focus:border-[#00F2FE] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <CheckCircle2 size={14} className="text-[#00F2FE] shrink-0" />
          <span>Minimum 10 characters with uppercase, lowercase, number, and symbol. Changing password revokes all existing sessions.</span>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2E9BFF] to-[#00F2FE] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black disabled:opacity-50"
        >
          {saving ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

