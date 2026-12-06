import { cn } from '@/lib/utils'

const assetPath = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`

// Brand badge: the Bear Agent mark (honey bear on its umber tile, public/bear-mark.png). The tile
// carries its own rounded shape and dark ground, so it reads the same in light and dark mode; size
// via className (default size-14).
export function BrandMark({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span className={cn('inline-flex size-14 shrink-0 items-center justify-center', className)} {...props}>
      <img alt="" className="size-full object-contain" src={assetPath('bear-mark.png')} />
    </span>
  )
}
