import { useMemo, useState } from 'react'
import { GlobeView, centroid, pointInPolygon } from '../globe/GlobeView'
import { cities, countries, countryFeatures, regionsMap } from '../game/data'
import { pickDailyItems, todaySeed } from '../game/dailySeed'
import { filterCities, filterCountries, hashFilter } from '../game/filters'
import { bucketForError, haversineKm } from '../game/scoring'
import { buildTrainQueue } from '../game/session'
import { defaultProgress, updateProgress } from '../game/spacedRep'
import { loadAttempts, loadDailyResult, loadProgress, loadSettings, saveAttempt, saveDailyResult, saveProgress, saveSettings } from '../game/storage'
import type { FilterConfig, GameItem } from '../game/types'

const defaultFilter: FilterConfig = { continents: [], rankMax: 3 }

export default function App() {
  const [screen, setScreen] = useState<'home'|'train'|'daily'|'stats'>('home')
  const [mode, setMode] = useState<'city'|'country'>('city')
  const [showLabels, setShowLabels] = useState(true)
  const [dueFirst, setDueFirst] = useState(true)
  const [filter, setFilter] = useState(loadSettings<FilterConfig>(defaultFilter))
  const [progress, setProgress] = useState(loadProgress())
  const [attempts, setAttempts] = useState(loadAttempts())
  const [feedback, setFeedback] = useState<{text:string; clicked?:[number,number]; correct?:[number,number]}>()
  const [queue, setQueue] = useState<GameItem[]>([])
  const [index, setIndex] = useState(0)

  const eligible = useMemo(() => mode === 'city' ? filterCities(cities, filter) : filterCountries(countries, filter), [mode, filter])
  const current = queue[index]

  const startTrain = () => {
    saveSettings(filter)
    setQueue(buildTrainQueue(eligible, progress, dueFirst, 20))
    setIndex(0)
    setScreen('train')
    setFeedback(undefined)
  }

  const startDaily = () => {
    const seed = todaySeed()
    const deck = (mode === 'city' ? cities.filter(c => c.rank <= 3) : countries)
    const fixed = loadDailyResult(seed)?.items || pickDailyItems(deck, 5, seed)
    saveDailyResult(seed, { items: fixed })
    setQueue(fixed)
    setIndex(0)
    setScreen('daily')
    setFeedback(undefined)
  }

  const handleGuess = (lat: number, lng: number) => {
    if (!current) return
    let correct = false
    let errorKm = 9999
    let correctCoord: [number, number] = [lat, lng]

    if (current.type === 'city') {
      errorKm = haversineKm(lat, lng, current.lat, current.lng)
      correct = errorKm < 200
      correctCoord = [current.lat, current.lng]
    } else {
      const feature = countryFeatures[Number(current.polygonFeatureId)]
      const ring = feature.geometry.coordinates[0].map((x:number[]) => [x[1], x[0]] as [number,number])
      correct = pointInPolygon([lat, lng], ring)
      if (correct) errorKm = 0
      else {
        const c = centroid(feature.geometry.coordinates[0])
        correctCoord = c
        errorKm = haversineKm(lat, lng, c[0], c[1])
      }
    }

    const bucket = bucketForError(errorKm)
    const p = progress[current.id] || defaultProgress(current.id)
    const nextProgress = { ...progress, [current.id]: updateProgress(p, correct, errorKm) }
    setProgress(nextProgress)
    saveProgress(nextProgress)

    const attempt = { itemId: current.id, ts: Date.now(), errorKm, correct, mode: screen === 'daily' ? 'daily' : 'train', filtersHash: hashFilter(filter) } as const
    saveAttempt(attempt)
    setAttempts((a) => [...a, attempt])
    setFeedback({ text: `${bucket} — ${Math.round(errorKm)}km away`, clicked:[lat,lng], correct:correctCoord })

    setTimeout(() => {
      setIndex((i) => i + 1)
      setFeedback(undefined)
    }, 950)
  }

  const accuracy = attempts.length ? Math.round((attempts.filter(a => a.correct).length / attempts.length) * 100) : 0

  return (
    <div style={{ fontFamily:'Inter,Arial,sans-serif', color:'#dceaff', background:'#09111e', minHeight:'100vh', padding:16 }}>
      <h1>MapTap Trainer MVP</h1>
      <div style={{ display:'flex', gap:8, marginBottom:12 }}>
        <button onClick={() => setScreen('home')}>Home</button>
        <button onClick={() => setScreen('train')}>Train</button>
        <button onClick={startDaily}>Daily 5</button>
        <button onClick={() => setScreen('stats')}>Stats</button>
      </div>

      {screen === 'home' && (
        <div style={{ display:'grid', gridTemplateColumns:'300px 1fr', gap:16 }}>
          <div>
            <h3>Setup</h3>
            <div>
              <label><input type='radio' checked={mode==='city'} onChange={() => setMode('city')} /> Cities</label>
              <label style={{marginLeft:12}}><input type='radio' checked={mode==='country'} onChange={() => setMode('country')} /> Countries</label>
            </div>
            <div>
              <p>Continent</p>
              {['north_america','south_america','europe','africa','asia','oceania'].map((c) => (
                <label key={c} style={{display:'block'}}>
                  <input type='checkbox' checked={filter.continents.includes(c)} onChange={(e)=>setFilter(f=>({ ...f, continents:e.target.checked ? [...f.continents,c] : f.continents.filter(x=>x!==c) }))} /> {c}
                </label>
              ))}
            </div>
            <div>
              <p>Region group</p>
              <select value={filter.region || ''} onChange={(e)=>setFilter(f=>({...f, region:e.target.value || undefined}))}>
                <option value=''>None</option>
                {Object.entries(regionsMap).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <p>Country ISO2</p>
              <input value={filter.countryIso2 || ''} onChange={(e)=>setFilter(f=>({...f, countryIso2:e.target.value.toUpperCase() || undefined}))} placeholder='US' maxLength={2} />
            </div>
            <div>
              <p>City rank ≤ {filter.rankMax}</p>
              <input type='range' min={1} max={6} value={filter.rankMax} onChange={(e)=>setFilter(f=>({...f, rankMax:Number(e.target.value)}))} />
            </div>
            <label><input type='checkbox' checked={showLabels} onChange={(e)=>setShowLabels(e.target.checked)} /> Show labels</label><br/>
            <label><input type='checkbox' checked={dueFirst} onChange={(e)=>setDueFirst(e.target.checked)} /> Due items first</label>
            <p>Eligible deck: {eligible.length}</p>
            <button onClick={startTrain}>Start training</button>
            <button onClick={startDaily} style={{marginLeft:8}}>Daily 5</button>
          </div>
          <GlobeView countriesGeo={countryFeatures.length ? {features: countryFeatures} : {features: []}} cities={cities} showLabels={showLabels} onGlobeClick={() => {}} />
        </div>
      )}

      {(screen === 'train' || screen === 'daily') && (
        <div>
          <p>{screen === 'daily' ? 'Daily mode' : 'Training mode'} — {index + 1} / {queue.length || 0}</p>
          <h3>{current ? `Tap ${current.name}` : 'Session complete!'}</h3>
          {feedback && <p style={{color:'#ffd166'}}>{feedback.text}</p>}
          {current && (
            <GlobeView
              countriesGeo={{features: countryFeatures}}
              cities={cities}
              activeItem={current}
              showLabels={showLabels}
              onGlobeClick={handleGuess}
              feedback={feedback}
            />
          )}
        </div>
      )}

      {screen === 'stats' && (
        <div>
          <h3>Stats</h3>
          <p>Total attempts: {attempts.length}</p>
          <p>Accuracy: {accuracy}%</p>
          <p>Items tracked: {Object.keys(progress).length}</p>
          <ol>
            {Object.values(progress).sort((a,b)=>b.avgErrorKm-a.avgErrorKm).slice(0,20).map((p) => <li key={p.itemId}>{p.itemId} — avg {Math.round(p.avgErrorKm)} km</li>)}
          </ol>
        </div>
      )}
    </div>
  )
}
