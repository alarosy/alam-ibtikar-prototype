import { useState } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import type { Role } from '../../data/types'
import { DemoBanner } from '../../components/layout/DemoBanner'
import { LogoMark } from '../../components/layout/Logo'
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
    <div className="min-h-dvh">
      <DemoBanner dateText={dateText} />
      <div className="flex justify-end p-4">
        <RoleSwitcher role={role} onChange={onRoleChange} />
      </div>
      <main className="mx-auto max-w-md px-4 pb-10">
        <div className="mb-6 flex flex-col items-center text-center">
          <LogoMark size={72} />
          <p className="mt-3 text-2xl font-bold">معهد عالم الابتكار</p>
          <p className="text-ink-700">منظومة الإدارة</p>
        </div>
        <form
          className="space-y-5 rounded-card bg-surface p-6 shadow-card"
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
              <h1 className="text-xl">تسجيل الدخول</h1>
              <Field label="اسم المستخدم" error={tried && !user.trim() ? 'اكتب اسم المستخدم.' : null}>
                {(a) => <input {...a} className="field" autoComplete="username" value={user} onChange={(e) => setUser(e.target.value)} />}
              </Field>
              <Field label="كلمة المرور" error={tried && !pass ? 'اكتب كلمة المرور.' : null}>
                {(a) => <input {...a} type="password" className="field" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />}
              </Field>
              <Button type="submit" className="w-full" icon={<KeyRound size={20} aria-hidden />}>دخول</Button>
              <p className="text-center text-sm text-ink-700">نسيت كلمة المرور؟ اطلب من المدير إعادة تعيينها.</p>
            </>
          ) : (
            <>
              <h1 className="flex items-center gap-2 text-xl"><ShieldCheck size={24} className="text-primary-700" aria-hidden /> رمز التحقق</h1>
              <p className="text-ink-700">افتح تطبيق المصادقة على هاتفك واكتب الرمز المكوّن من 6 أرقام. هذه الخطوة إلزامية لحساب المدير.</p>
              <Field label="الرمز" error={tried && !/^\d{6}$/.test(code) ? 'الرمز 6 أرقام.' : null}>
                {(a) => (
                  <input {...a} className="field num text-center text-2xl tracking-[0.5em]" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                    value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
                )}
              </Field>
              <Button type="submit" className="w-full">تأكيد</Button>
              <button type="button" className="min-h-11 w-full text-primary-700 hover:underline" onClick={() => setStep('password')}>رجوع</button>
            </>
          )}
        </form>
        <p className="mt-4 text-center text-sm text-ink-500">في النموذج يُقبل أي إدخال. تُقفل المحاولات المتكررة الخاطئة في المنظومة الحقيقية.</p>
      </main>
    </div>
  )
}
