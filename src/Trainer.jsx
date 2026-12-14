import React, { useEffect, useRef, useState } from 'react'
import { BookOpen, ChevronDown, Eye, SkipForward, Volume2 } from 'lucide-react'

const tuning = [40, 45, 50, 55, 59, 64] // MIDI pitches, low E to high E
const notes = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
const name = pitch => notes[pitch % 12]
const frets = Array.from({length: 9}, (_, i) => i)
const modes = ['All positions', 'Open strings', 'Frets 1–8']

function shuffle(mode, last) {
  const deck = tuning.flatMap((pitch, index) => frets
    .filter(f => !mode || (mode === 1 ? f === 0 : f > 0))
    .map(fret => ({string: 6 - index, fret, pitch: pitch + fret})))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  if (deck[0].pitch === last) deck.push(deck.shift())
  return deck
}

let audio
function play(pitch) {
  audio ??= new AudioContext()
  audio.resume()
  const now = audio.currentTime
  const frequency = 440 * 2 ** ((pitch - 69) / 12)
  for (const [i, amplitude] of [0.32, 0.15, 0.08, 0.035, 0.02].entries()) {
    const wave = audio.createOscillator()
    const gain = audio.createGain()
    wave.frequency.value = frequency * (i + 1)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(amplitude, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2 / Math.sqrt(i + 1))
    wave.connect(gain).connect(audio.destination)
    wave.start(now)
    wave.stop(now + 2)
  }
}

function Board({question, solved}) {
  const {string, fret, pitch} = question
  return <div className="board" aria-hidden="true">
    <div className="neck">
      {frets.slice(1).map(f => <div key={f} className="fret">
        {[3,5,7].includes(f) && <i/>}
      </div>)}
    </div>
    {tuning.map((open, i) => {
      const target = 6 - i === string
      return <div key={open} className="wire" style={{top: (5.5-i)*100/6+'%', '--gauge': 4.5-i*0.65+'px'}}>
        {!(target && !fret) && <b>{name(open)}</b>}
        {target && <span className={'marker '+(solved ? 'solved' : '')}
          style={{left: (fret-0.5)*12.5+'%'}}>{solved ? name(pitch) : '?'}</span>}
      </div>
    })}
    <div className="numbers">{frets.map(f =>
      <span key={f} className={f === fret ? 'current' : ''}>{f}</span>)}</div>
  </div>
}

export default function Trainer() {
  const [mode, setMode] = useState(0)
  const [deck, setDeck] = useState(() => shuffle(0))
  const [guess, setGuess] = useState(null)
  const question = deck[0]
  const answer = name(question.pitch)
  const correct = guess === answer
  const revealed = guess === 'show'
  const solved = correct || revealed
  const advance = useRef(null)

  function next(newMode = mode) {
    clearTimeout(advance.current)
    setGuess(null)
    setDeck(newMode === mode && deck.length > 1 ? deck.slice(1) : shuffle(newMode, question.pitch))
    setMode(newMode)
  }
  useEffect(() => () => clearTimeout(advance.current), [])

  function choose(note) {
    if (solved) return
    setGuess(note)
    if (note === answer) advance.current = setTimeout(next, 850)
  }

  return <div className="trainer">
    <header>
      <div className="brand"><img src="/pick.svg" alt=""/>strummm</div>
      <nav>
        <a href="/library"><BookOpen size={18}/>Library</a>
        <label>{modes[mode]}<ChevronDown size={16}/>
          <select aria-label="Practice mode" value={mode} onChange={e => next(Number(e.target.value))}>
            {modes.map((m,i) => <option key={m} value={i}>{m}</option>)}
          </select>
        </label>
      </nav>
    </header>
    <main>
      <h1>Name that note<span>.</span></h1>
      <div className="prompt" aria-live="polite">
        String {question.string} <i/> {question.fret ? 'Fret '+question.fret : 'Open'}
        <button aria-label="Play note" title="Play note" onClick={() => play(question.pitch)}><Volume2 size={19}/></button>
      </div>
      <Board question={question} solved={solved}/>
      <div className="keyboard">
        {notes.map((note,i) => <button key={note}
          style={{gridColumn: [1,2,3,4,5,7,8,9,10,11,12,13][i]+' / span 2'}}
          className={(note.length > 1 ? 'sharp' : 'natural') +
            (solved && note === answer ? ' right' : guess === note ? ' wrong' : '')}
          onClick={() => choose(note)}>{note}</button>)}
      </div>
      <div className="actions">
        <span role="status">{correct ? 'Correct!' : revealed ? 'Answer: '+answer : guess ? 'Try again' : ''}</span>
        {!solved && <button onClick={() => setGuess('show')}><Eye size={17}/>Reveal</button>}
        {!correct && <button onClick={() => next()}>{revealed ? 'Next note' : 'Skip'}<SkipForward size={16}/></button>}
      </div>
    </main>
  </div>
}
