import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Route, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { api, ApiError, auth } from '@/lib/api'

/** 首次使用设置管理员账号。后续用账号密码换取本浏览器的面板会话。 */
type Mode = 'loading' | 'register' | 'password'

export function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [mode, setMode] = useState<Mode>('loading')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    fetch('/admin/auth/mode')
      .then((r) => (r.ok ? r.json() : { registered: true }))
      .then((d: { registered?: boolean; username?: string }) => {
        if (!alive) return
        if (d.registered) {
          setMode('password')
          if (typeof d.username === 'string' && d.username !== '') setUsername(d.username)
        } else {
          setMode('register')
        }
      })
      .catch(() => {
        // 连不上时也先给登录表单：真连不上，提交时会给出更具体的报错。
        if (alive) setMode('password')
      })
    return () => {
      alive = false
    }
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      if (mode === 'register') {
        if (password !== confirm) {
          setErr('两次输入的密码不一致')
          return
        }
        const res = await api<{ ok: boolean; token: string }>('/admin/auth/register', {
          json: { username: username.trim(), password },
        })
        auth.set(res.token)
      } else {
        const res = await api<{ ok: boolean; token: string }>('/admin/auth/login', {
          json: { username: username.trim(), password },
        })
        auth.set(res.token)
      }
      onLogin()
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status === 401) setErr('账号或密码不正确')
        else if (e.status === 409) {
          setMode('password')
          setErr('管理员账号已经设置过了，请直接登录')
        } else if (e.status === 429) setErr(e.message)
        else setErr(e.message)
      } else {
        setErr('连不上网关：' + (e as Error).message)
      }
    } finally {
      setBusy(false)
    }
  }

  const filled =
    mode === 'register'
      ? username.trim() !== '' && password !== '' && confirm !== ''
      : username.trim() !== '' && password !== ''

  const title = mode === 'register' ? '设置管理员账号' : '登录控制台'
  const subtitle =
    mode === 'register'
      ? '第一次使用，请设置管理员账号与密码。服务端只保存密码哈希。'
      : '用面板账号和密码登录。客户端调用 API 请使用受限子密钥。'

  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[#F5F5F7] px-4 py-10 text-[#1D1D1F] dark:bg-[#09090B] dark:text-[#EDEDEF]">
      {/* 细腻柔和顶部环境光晕（纯装饰，不响应指针） */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(0,113,227,0.10),transparent)] dark:bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(10,132,255,0.16),transparent)]"
      />

      <div className="relative z-10 w-full max-w-[400px] min-w-0">
        {/* 居中高质感微光边框卡片 */}
        <div className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] sm:p-8 dark:border-white/[0.08] dark:bg-[#121215] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_18px_42px_rgba(0,0,0,0.5)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0071E3] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_8px_rgba(0,113,227,0.28)] dark:bg-[#0A84FF]">
                <Route className="size-5" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold tracking-tight">free-llm-router</div>
                <div className="text-muted-foreground truncate text-xs">多账号池智能路由网关</div>
              </div>
            </div>
            <Badge tone="neutral" className="font-sans tabular-nums">
              v{__APP_VERSION__}
            </Badge>
          </div>

          <div className="mt-6">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            <p className="text-muted-foreground mt-1 text-[13px] leading-relaxed">{subtitle}</p>
          </div>
          <form onSubmit={submit} className="mt-6" noValidate>
            {mode === 'loading' ? (
              <div className="text-muted-foreground mt-8 flex items-center gap-2 text-[13px]">
                <Loader2 className="size-4 animate-spin" /> 正在检查登录方式…
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="username">账号</Label>
                  <div className="relative">
                    <UserRound className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
                    <Input
                      id="username"
                      name="username"
                      required
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="h-10 pl-9"
                      placeholder={mode === 'register' ? '给自己起个账号，如 admin' : '账号'}
                      autoFocus
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="password">密码</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      required
                      type={show ? 'text' : 'password'}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-10 pr-10"
                      placeholder={mode === 'register' ? '至少 6 位' : '密码'}
                    />
                    <button
                      type="button"
                      onClick={() => setShow((v) => !v)}
                      className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer"
                      aria-label={show ? '隐藏' : '显示'}
                    >
                      {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
                {mode === 'register' && (
                  <div>
                    <Label htmlFor="confirm">确认密码</Label>
                    <Input
                      id="confirm"
                      name="confirm"
                      required
                      type={show ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      className="h-10"
                      placeholder="再输一次"
                    />
                  </div>
                )}
              </div>
            )}

            {err && (
              <div role="alert" aria-live="polite" className="border-danger/25 bg-danger/[0.06] text-danger mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                <span className="min-w-0 flex-1 break-words">{err}</span>
              </div>
            )}

            {mode !== 'loading' && (
              <Button type="submit" className="mt-5 h-10 w-full" disabled={!filled || busy}>
                {busy ? (
                  <Loader2 className="animate-spin" />
                ) : mode === 'register' ? (
                  <>
                    创建并进入控制台 <ShieldCheck />
                  </>
                ) : (
                  <>
                    进入控制台 <ArrowRight />
                  </>
                )}
              </Button>
            )}

          </form>
          <div className="text-muted-foreground mt-6 space-y-2 border-t pt-4 text-xs leading-relaxed">
            <div className="flex items-start gap-1.5">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[#30D158]" strokeWidth={1.75} />
              <span>浏览器保存登录会话。可在「配置 → 安全与跨域」修改账号与密码。</span>
            </div>
            {['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && (
              <p>忘记密码时，可在本机程序目录运行 reset-panel-account.mjs 重置。</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
