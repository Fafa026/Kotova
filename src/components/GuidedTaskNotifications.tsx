export interface GuidedTaskNotification {
  id: number
  message: string
}

interface GuidedTaskNotificationsProps {
  notifications: readonly GuidedTaskNotification[]
}

export function GuidedTaskNotifications({ notifications }: GuidedTaskNotificationsProps) {
  if (!notifications.length) return null

  return (
    <div className="fixed bottom-4 right-4 z-[70] flex max-w-sm flex-col gap-2">
      {notifications.map(notification => (
        <div key={notification.id} role="status" className="rounded-lg border border-slate-200 bg-white p-4 text-sm shadow-lg">
          <p className="font-bold text-slate-900">{notification.message}</p>
          <a href="#/aloitus" className="mt-2 inline-block font-bold text-blue-700 underline underline-offset-2">
            Takaisin aloitukseen
          </a>
        </div>
      ))}
    </div>
  )
}
