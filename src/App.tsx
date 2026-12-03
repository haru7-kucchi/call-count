import { useState } from 'react'
import { HistoryScreen } from './components/HistoryScreen'
import { MainScreen } from './components/MainScreen'
import { useCallData } from './hooks/useCallData'
import { useToday } from './hooks/useToday'
import { canUndo, getDay } from './lib/store'

export default function App() {
  const today = useToday()
  const { data, record, undo, importData, removeDay, removeAll } = useCallData(today)
  const [view, setView] = useState<'main' | 'history'>('main')

  if (view === 'history') {
    return (
      <HistoryScreen
        today={today}
        days={data.days}
        onBack={() => setView('main')}
        onImport={importData}
        onDeleteDay={removeDay}
        onDeleteAll={removeAll}
      />
    )
  }

  const last = data.undo[data.undo.length - 1]
  return (
    <MainScreen
      today={today}
      counts={getDay(data, today)}
      canUndo={canUndo(data, today)}
      lastKey={last?.key ?? null}
      onRecord={record}
      onUndo={() => undo()?.key ?? null}
      onOpenHistory={() => setView('history')}
    />
  )
}
