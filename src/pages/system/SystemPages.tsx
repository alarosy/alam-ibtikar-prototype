import { ShieldOff } from 'lucide-react'
import { ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'

export function NotAllowedPage({ roleName, homePath }: { roleName: string; homePath: string }) {
  return (
    <Card className="mx-auto max-w-lg text-center">
      <ShieldOff size={48} className="mx-auto text-ink-500" aria-hidden />
      <h1 className="mt-3 text-2xl">هذه الصفحة لا تظهر لدور «{roleName}»</h1>
      <p className="mt-2 text-ink-700">كل مستخدم يرى ما يخص عمله فقط. غيّر الدور من أعلى الشاشة، أو عُد إلى صفحتك.</p>
      <ButtonLink to={homePath} className="mt-6">اذهب إلى صفحتي</ButtonLink>
    </Card>
  )
}

export function NotFoundPage({ homePath, what = 'الصفحة' }: { homePath: string; what?: string }) {
  return (
    <Card className="mx-auto max-w-lg text-center">
      <h1 className="text-2xl">لم نجد {what}</h1>
      <p className="mt-2 text-ink-700">ربما الرابط ناقص أو قديم.</p>
      <ButtonLink to={homePath} className="mt-6">العودة</ButtonLink>
    </Card>
  )
}
