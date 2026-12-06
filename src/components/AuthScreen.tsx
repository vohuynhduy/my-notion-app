import { useEffect, useState } from "react";
import {
  acceptInvite,
  getSettings,
  login,
  oauthLogin,
  signup,
} from "@netlify/identity";
import { ArrowRight, CheckSquare, FileText, Lock, Mail, User } from "lucide-react";
import type { AppUser } from "../types";

interface AuthScreenProps {
  inviteToken: string | null;
  onAuthSuccess: (user: AppUser) => void;
  onEnterDemo: () => void;
}

type OAuthProvider = "google" | "github" | "gitlab" | "bitbucket";

const PROVIDER_LABELS: Record<OAuthProvider, string> = {
  google: "Tiếp tục với Google",
  github: "Tiếp tục với GitHub",
  gitlab: "Tiếp tục với GitLab",
  bitbucket: "Tiếp tục với Bitbucket",
};

export function AuthScreen({
  inviteToken,
  onAuthSuccess,
  onEnterDemo,
}: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [providers, setProviders] = useState<OAuthProvider[]>([]);
  const [signupDisabled, setSignupDisabled] = useState(false);

  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  useEffect(() => {
    if (isLocalhost) return;
    let active = true;
    getSettings()
      .then((settings: unknown) => {
        if (!active || !settings || typeof settings !== "object") return;
        const s = settings as {
          disable_signup?: boolean;
          external?: Record<string, boolean>;
        };
        if (s.disable_signup) setSignupDisabled(true);
        if (s.external) {
          const enabled = (
            ["google", "github", "gitlab", "bitbucket"] as OAuthProvider[]
          ).filter((p) => Boolean(s.external?.[p]));
          setProviders(enabled);
        }
      })
      .catch(() => {
        // Identity might not be enabled yet on the Netlify project
      });
    return () => {
      active = false;
    };
  }, [isLocalhost]);

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteToken) return;
    setError(null);
    setLoading(true);
    try {
      const user = await acceptInvite(inviteToken, password);
      onAuthSuccess({
        id: user.id,
        email: user.email ?? "",
        fullName:
          typeof user.userMetadata?.full_name === "string"
            ? user.userMetadata.full_name
            : undefined,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể kích hoạt lời mời."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === "login") {
        const user = await login(email.trim(), password);
        onAuthSuccess({
          id: user.id,
          email: user.email ?? "",
          fullName:
            typeof user.userMetadata?.full_name === "string"
              ? user.userMetadata.full_name
              : undefined,
        });
      } else {
        const user = await signup(email.trim(), password, {
          full_name: fullName.trim() || undefined,
        });
        if (user && user.confirmedAt) {
          onAuthSuccess({
            id: user.id,
            email: user.email ?? email.trim(),
            fullName: fullName.trim() || undefined,
          });
        } else {
          setInfo(
            "Đăng ký thành công! Vui lòng kiểm tra hộp thư email để xác nhận tài khoản trước khi đăng nhập."
          );
          setMode("login");
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Đăng nhập thất bại.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-9 w-9 rounded-lg bg-[#EA6A2A] text-white flex items-center justify-center font-bold text-base">
            N
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">NotionFlow</h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Ghi chú & Quản lý công việc
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-6 text-xs text-neutral-600 dark:text-neutral-400">
          <div className="flex items-center gap-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 px-3 py-2">
            <FileText className="w-4 h-4 text-blue-500 shrink-0" />
            <span>Docs & Checklist</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 px-3 py-2">
            <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Kanban & Tasks</span>
          </div>
        </div>

        {inviteToken ? (
          <form onSubmit={handleInviteSubmit} className="space-y-4">
            <h2 className="text-base font-medium">
              Tạo mật khẩu để hoàn tất lời mời
            </h2>
            <div>
              <label className="block text-xs font-medium mb-1.5 text-neutral-600 dark:text-neutral-300">
                Mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-300"
                />
              </div>
            </div>
            {error && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 rounded-lg px-3 py-2">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 py-2.5 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
            >
              {loading ? "Đang xử lý..." : "Kích hoạt tài khoản"}
            </button>
          </form>
        ) : (
          <>
            <div className="flex rounded-lg bg-neutral-100 dark:bg-neutral-800 p-1 mb-5 text-sm">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`flex-1 py-1.5 rounded-md font-medium transition cursor-pointer ${
                  mode === "login"
                    ? "bg-white dark:bg-neutral-700 shadow-xs text-neutral-900 dark:text-white"
                    : "text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
                }`}
              >
                Đăng nhập
              </button>
              {!signupDisabled && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 rounded-md font-medium transition cursor-pointer ${
                    mode === "signup"
                      ? "bg-white dark:bg-neutral-700 shadow-xs text-neutral-900 dark:text-white"
                      : "text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
                  }`}
                >
                  Đăng ký
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="block text-xs font-medium mb-1.5 text-neutral-600 dark:text-neutral-300">
                    Tên hiển thị
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="VD: Minh Duy"
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-300"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium mb-1.5 text-neutral-600 dark:text-neutral-300">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5 text-neutral-600 dark:text-neutral-300">
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-300"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}
              {info && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg px-3 py-2">
                  {info}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || isLocalhost}
                className="w-full rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 py-2.5 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
              >
                {loading
                  ? "Đang xử lý..."
                  : mode === "login"
                  ? "Đăng nhập"
                  : "Tạo tài khoản"}
              </button>
            </form>

            {providers.length > 0 && (
              <div className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                {providers.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => oauthLogin(p)}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 py-2 text-sm font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800 transition cursor-pointer"
                  >
                    {PROVIDER_LABELS[p]}
                  </button>
                ))}
              </div>
            )}

            {isLocalhost && (
              <div className="mt-5 pt-5 border-t border-neutral-200 dark:border-neutral-800">
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3">
                  <strong>Đang chạy trên localhost:</strong> Netlify Identity chỉ
                  hoạt động sau khi deploy lên Netlify. Bạn có thể bấm nút dưới
                  để dùng thử ngay toàn bộ giao diện trên máy:
                </p>
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-neutral-900 py-2.5 text-sm font-medium hover:opacity-90 transition cursor-pointer"
                >
                  Vào chế độ dùng thử Local
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
