import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Volume2 } from 'lucide-react'
import { Button } from './components/ui/button'
import { Card } from './components/ui/card'

const strings = ['Low E', 'A', 'D', 'G', 'B', 'High E']
const modes = ['Find the string', 'Name the string', 'Frets 1–8', 'All positions']
const tuning = [40, 45, 50, 55, 59, 64] // MIDI pitches, low E to high E
const notes = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
const name = pitch => notes[pitch % 12]
const frets = Array.from({length: 9}, (_, i) => i)

function shuffle(mode, last) {
  const deck = tuning.flatMap((pitch, index) => frets
    .filter(f => mode === 3 || (mode < 2 ? f === 0 : f > 0))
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


function Diagram({ question, find, solved, guess, choose }) {
  const rows = question.fret ? 8 : 4
  return (
    <div className="relative grid grid-cols-6 max-w-[336px] mx-auto">
      <div className="absolute inset-x-[8.333%] top-9 border-t-[3px] border-foreground pointer-events-none">
        {frets.slice(1, rows + 1).map(f => (
          <div key={f} className="h-7 border-b border-muted-foreground/60 relative">
            {question.fret > 0 && <span className="absolute right-full pr-3 text-xs text-muted-foreground leading-7">{f}</span>}
          </div>
        ))}
      </div>
      {strings.map((label, i) => {
        const number = 6 - i
        const active = number === question.string && (!find || solved)
        const wrong = find && guess === label && !solved
        const Tag = find ? 'button' : 'div'
        return (
          <Tag key={label} className={`relative flex flex-col items-center text-sm rounded-md
            ${find && !solved ? 'md:hover:bg-yellow-500/10 focus-visible:ring-2 focus-visible:ring-yellow-500' : ''}
            ${wrong ? 'text-red-500' : active ? 'text-yellow-500' : 'text-muted-foreground'}`}
            {...(find ? {'aria-label': 'String '+number, onClick: () => choose(label)} : {})}>
            <span className="h-9 leading-9">{solved && !question.fret ? label : number}</span>
            <span className="bg-current" style={{height: rows * 28 + 3, width: active ? 4 : 3 - i * 0.4}} />
            {active && <span className="absolute w-5 h-5 rounded-full bg-yellow-500 ring-2 ring-card"
              style={{top: question.fret ? 15 + question.fret * 28 : 27}} />}
          </Tag>
        )
      })}
    </div>
  )
}

export default function Trainer() {
  const [mode, setMode] = useState(0)
  const [deck, setDeck] = useState(() => shuffle(0))
  const [guess, setGuess] = useState(null)
  const question = deck[0]
  const find = mode === 0
  const answer = mode < 2 ? strings[6 - question.string] : name(question.pitch)
  const choices = mode === 1 ? ['A', 'B', 'D', 'G', 'Low E', 'High E'] : notes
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


  return (
    <motion.main initial={{opacity: 0, y: 12}} animate={{opacity: 1, y: 0}} className="py-6">
      <div className="flex items-center justify-between gap-2 mb-5">
        <h2 className="font-newsreader italic text-lg">Note practice</h2>
        <select aria-label="Practice mode" value={mode} onChange={e => next(Number(e.target.value))}
          className="bg-secondary text-foreground border border-border rounded-md text-sm p-2">
          <optgroup label="Open strings">
            <option value="0">{modes[0]}</option>
            <option value="1">{modes[1]}</option>
          </optgroup>
          <optgroup label="Fretboard">
            <option value="2">{modes[2]}</option>
            <option value="3">{modes[3]}</option>
          </optgroup>
        </select>
      </div>
      <Card className="text-center px-3 sm:px-6 py-5">
        <div className="flex justify-center items-center gap-2 mb-3">
          <h3 aria-live="polite" className="font-newsreader text-2xl font-bold">
            {find ? 'Find ' + answer : 'String ' + question.string + (question.fret ? ' · Fret ' + question.fret : ' · Open')}
          </h3>
          <Button variant="ghost" size="icon" aria-label="Play note" onClick={() => play(question.pitch)}>
            <Volume2 className="w-4 h-4" />
          </Button>
        </div>
        <Diagram question={question} find={find} solved={solved} guess={guess} choose={choose} />
        {find ? (
          <p className="mt-5 text-sm text-muted-foreground">Tap an open string. The thickest is on the left.</p>
        ) : (
          <div className="mt-6 mx-auto max-w-md grid grid-cols-3 sm:grid-cols-6 gap-2">
            {choices.map(note => (
              <Button key={note} variant="outline" onClick={() => choose(note)}
                className={`px-1 font-newsreader text-base ${solved && note === answer ? 'border-yellow-500 bg-yellow-500/10' : guess === note ? 'border-red-500' : 'md:hover:border-yellow-500'}`}>
                {note}
              </Button>
            ))}
          </div>
        )}
        <p role="status" className="mt-4 h-6 font-newsreader italic">
          {solved ? (correct ? 'Correct! ' : '') + (find ? answer + ' is string ' + question.string : answer) : guess ? 'Try again' : ''}
        </p>
        <div className="flex h-10 items-center justify-center text-muted-foreground font-newsreader italic">
          {!solved && <Button variant="ghost" onClick={() => setGuess('show')}>Reveal</Button>}
          {!solved && <span>/</span>}
          {!correct && <Button variant="ghost" onClick={() => next()}>{revealed ? 'Next' : 'Skip'}</Button>}
        </div>
      </Card>
    </motion.main>
  )
}
