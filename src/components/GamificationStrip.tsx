import { Flame } from 'lucide-react'
import { formatStreakDays } from '../gamification'
import { useTasks } from '../context/TasksContext'

export function GamificationStrip() {
  const { gamification } = useTasks()
  const { level, xpIntoLevel, xpForNext, streak, streakActive, percent, caption } = gamification
  const streakLabel = formatStreakDays(streak)
  const streakTitle = streakActive
    ? `Серия: ${streakLabel} подряд`
    : 'Серия начнётся с первой выполненной задачи'

  return (
    <section className="gamification" aria-label="Прогресс дня">
      <div className="gamification__top">
        <div className="gamification__level">
          <div className="gamification__level-line">
            <span className="gamification__label">УРОВЕНЬ {level}</span>
            <span className="gamification__xp">
              {xpIntoLevel} / {xpForNext} XP
            </span>
          </div>
          <div
            className="gamification__xp-track"
            role="progressbar"
            aria-label="Опыт текущего уровня"
            aria-valuemin={0}
            aria-valuemax={xpForNext}
            aria-valuenow={xpIntoLevel}
          >
            <span className="gamification__xp-fill" style={{ width: `${xpIntoLevel}%` }} />
          </div>
        </div>

        <div
          className={`gamification__streak${streakActive ? ' gamification__streak--active' : ''}`}
          title={streakTitle}
          aria-label={streakTitle}
        >
          <Flame
            size={20}
            strokeWidth={1.8}
            fill={streakActive ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span>{streakLabel}</span>
        </div>
      </div>

      <div className="gamification__daily">
        <span className={`gamification__percent${percent === 100 ? ' gamification__percent--full' : ''}`}>
          {percent}%
        </span>
        <span className="gamification__caption">{caption}</span>
      </div>

      <div
        className="gamification__bar"
        role="progressbar"
        aria-label="Выполнено сегодня"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <span className="gamification__bar-fill" style={{ width: `${percent}%` }} />
      </div>
    </section>
  )
}
