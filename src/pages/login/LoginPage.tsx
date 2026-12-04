import { useState } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import type { Role } from '../../data/types'
import { DemoBanner } from '../../components/layout/DemoBanner'
import { Logo } from '../../components/layout/Logo'
import { Eyebrow } from '../../components/ui/Card'
import { RoleSwitcher } from '../../components/layout/RoleSwitcher'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'

export interface LoginPageProps {
  role: Role
  dateText: string
  needsTwoFactor: boolean
  onRoleChange: (r: Role) => void
  onLogin: () => void
}

/** Shape only: any input is accepted in the prototype. */
export function LoginPage({ role, dateText, needsTwoFactor, onRoleChange, onLogin }: LoginPageProps) {
  const [step, setStep] = useState<'password' | 'code'>('password')
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [code, setCode] = useState('')
  const [tried, setTried] = useState(false)

  return (
    <div className="dark-surface glow-dark min-h-dvh text-white">
      <DemoBanner dateText={dateText} />
      <div className="flex items-center justify-between gap-3 p-4 lg:px-10">
        <Logo compact onDark />
        <RoleSwitcher role={role} onChange={onRoleChange} />
      </div>
      <main className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-6 pb-12 lg:grid-cols-[1.1fr_440px] lg:px-10 lg:pt-16">
        <div>
          <Eyebrow dark>معهد عالم الابتكار · سبها</Eyebrow>
          <p className="font-display text-[2.25rem] leading-[3.25rem] font-extrabold text-white sm:text-hero">
            كل ما يخص المعهد،
            <br />
            في مكان واحد.
          </p>
          <p className="mt-4 max-w-xl text-lg text-white/85">التسجيل والرسوم والإيصالات والدرجات والحضور، بخطوات واضحة وبسيطة.</p>
        </div>
        <form
          className="space-y-5 rounded-card border border-night-700 bg-night-800/90 p-6 shadow-dialog backdrop-blur"
          onSubmit={(e) => {
            e.preventDefault()
            setTried(true)
            if (step === 'password') {
              if (!user.trim() || !pass) return
              setTried(false)
              if (needsTwoFactor) setStep('code')
              else onLogin()
            } else if (/^\d{6}$/.test(code)) onLogin()
          }}
        >
          {step === 'password' ? (
            <>
              <h1 className="text-2xl font-extrabold text-white">تسجيل الدخول</h1>
              <Field label="اسم المستخدم" error={tried && !user.trim() ? 'اكتب اسم المستخدم.' : null}>
                {(a) => <input {...a} className="field" autoComplete="username" value={user} onChange={(e) => setUser(e.target.value)} />}
              </Field>
              <Field label="كلمة المرور" error={tried && !pass ? 'اكتب كلمة المرور.' : null}>
                {(a) => <input {...a} type="password" className="field" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />}
              </Field>
              <Button type="submit" className="w-full" icon={<KeyRound size={20} aria-hidden />}>دخول</Button>
              <p className="text-center text-sm text-on-dark-muted">نسيت كلمة المرور؟ اطلب من المدير إعادة تعيينها.</p>
            </>
          ) : (
            <>
              <h1 className="flex items-center gap-2 text-2xl font-extrabold text-white"><ShieldCheck size={26} className="text-lime-400" aria-hidden /> رمز التحقق</h1>
              <p className="text-on-dark-muted">افتح تطبيق المصادقة على هاتفك واكتب الرمز المكوّن من 6 أرقام. هذه الخطوة إلزامية لحساب المدير.</p>
              <Field label="الرمز" error={tried && !/^\d{6}$/.test(code) ? 'الرمز 6 أرقام.' : null}>
                {(a) => (
                  <input {...a} className="field num text-center text-2xl tracking-[0.5em]" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                    value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
                )}
              </Field>
              <Button type="submit" className="w-full">تأكيد</Button>
              <button type="button" className="min-h-11 w-full text-lime-400 hover:underline" onClick={() => setStep('password')}>رجوع</button>
            </>
          )}
          <p className="text-center text-sm text-on-dark-muted">في النموذج يُقبل أي إدخال. تُقفل المحاولات المتكررة الخاطئة في المنظومة الحقيقية.</p>
        </form>
      </main>
    </div>
  )
}
