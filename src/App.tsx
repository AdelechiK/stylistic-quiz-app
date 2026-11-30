import { useEffect, useState } from 'react'
import { QuizProvider, useQuiz } from './state/QuizContext'
import { Invitation } from './screens/Invitation'
import { Name } from './screens/Name'
import { Gateway } from './screens/Gateway'
import { Quiz } from './screens/Quiz'
import { Results } from './screens/Results'
import { Missed } from './screens/Missed'
import { Privacy } from './screens/Privacy'
import { initLocationListener, isPrivacyPath, subscribeLocation } from './lib/navigation'

function usePrivacyRoute() {
  const [privacy, setPrivacy] = useState(isPrivacyPath)

  useEffect(() => {
    const sync = () => setPrivacy(isPrivacyPath())
    const unsubscribe = subscribeLocation(sync)
    const removePop = initLocationListener()
    return () => {
      unsubscribe()
      removePop()
    }
  }, [])

  return privacy
}

function QuizFlow() {
  const { state } = useQuiz()

  return (
    <>
      <div className="app">
        {state.screen === 'invite' ? <Invitation /> : null}
        {state.screen === 'name' ? <Name /> : null}
        {state.screen === 'gateway' ? <Gateway /> : null}
        {state.screen === 'quiz' ? <Quiz /> : null}
        {state.screen === 'results' ? <Results /> : null}
        {state.screen === 'missed' ? <Missed /> : null}
      </div>
      {state.toast ? (
        <div className="toast" data-visible="true" role="status">
          {state.toast}
        </div>
      ) : null}
    </>
  )
}

export function App() {
  const privacy = usePrivacyRoute()

  return (
    <QuizProvider>
      {privacy ? (
        <main className="app">
          <Privacy />
        </main>
      ) : (
        <QuizFlow />
      )}
    </QuizProvider>
  )
}
