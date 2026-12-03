import { useRef, useState } from 'react'
import type { CategoryDef } from '../lib/categories'

interface Props {
  def: CategoryDef
  count: number
  onPress: () => void
}

export function RecordButton({ def, count, onPress }: Props) {
  const [bubbles, setBubbles] = useState<number[]>([])
  const seq = useRef(0)

  const handle = () => {
    onPress()
    navigator.vibrate?.(10)
    const id = ++seq.current
    setBubbles((b) => [...b.slice(-4), id])
  }

  return (
    <button
      type="button"
      className={`rec-btn rec-${def.key}`}
      onClick={handle}
      aria-label={`${def.label}を記録（現在${count}件）`}
    >
      <span className="rec-label">{def.label}</span>
      <span className="rec-en">{def.en}</span>
      <span key={count} className="rec-count">
        {count}
      </span>
      {bubbles.map((id) => (
        <span
          key={id}
          className="rec-bubble"
          aria-hidden
          onAnimationEnd={() => setBubbles((b) => b.filter((x) => x !== id))}
        >
          +1
        </span>
      ))}
    </button>
  )
}
