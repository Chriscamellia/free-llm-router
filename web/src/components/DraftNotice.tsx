import { Button } from '@/components/ui/button'

export function DraftNotice({ onRestore }: { onRestore?: () => void }) {
  return (
    <div
      role="status"
      className={onRestore ? '' : 'px-5 pb-3'}
    >
      <div className="flex items-center gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
        <span className="flex-1">这项配置已有更新，已保留你的草稿。「还原」会载入最新配置，保存会覆盖更新。</span>
        {onRestore && <Button type="button" variant="ghost" size="sm" onClick={onRestore}>还原</Button>}
      </div>
    </div>
  )
}
