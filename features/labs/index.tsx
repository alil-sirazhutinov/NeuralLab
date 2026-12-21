'use client'

import type {LabProps} from './common'
import Train from './Train'
import Vision from './Vision'
import Language from './Language'
import Generate from './Generate'
import './labs.css'

export default function Labs(p:LabProps) {
  const Page = p.lab==='train' ? Train : p.lab==='vision' ? Vision : p.lab==='language' ? Language : Generate
  return <Page key={p.lab} {...p} initial={p.initial?.lab===p.lab && p.initial.version===1 ? p.initial : undefined}/>
}
