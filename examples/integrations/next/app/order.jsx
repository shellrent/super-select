'use client'

import { useEffect, useRef, useState } from 'react'
import { SuperSelect } from '@shellrent/super-select'

export default function OrderForm() {
  const country = useRef(null)
  const labels = useRef(null)
  const [value, setValue] = useState('')
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    if (!visible) return
    // The component changes the DOM around the fields: React renders them once and
    // leaves them alone, the effect creates the instances and disposes them on unmount.
    const select = country.current
    const instances = [
      new SuperSelect(select, { liveSearch: true }),
      new SuperSelect(labels.current, { tags: true })
    ]
    const onChanged = () => setValue(select.value)
    select.addEventListener(SuperSelect.eventName('changed'), onChanged)
    return () => {
      select.removeEventListener(SuperSelect.eventName('changed'), onChanged)
      instances.forEach(instance => instance.dispose())
    }
  }, [visible])
  return <>
    <button type="button" onClick={() => setVisible(current => !current)}>Show/hide form</button>
    {visible && <form id="order" onSubmit={event => event.preventDefault()}>
      <div>
        <label htmlFor="country">Country</label>
        <select ref={country} id="country" name="country" defaultValue="it">
          <option value="it">Italy</option>
          <option value="fr">France</option>
          <option value="de">Germany</option>
        </select>
        <label htmlFor="labels">Labels</label>
        <input ref={labels} id="labels" name="labels" defaultValue="web,mail" />
      </div>
      <button type="submit">Confirm</button><button type="reset">Reset</button>
    </form>}
    <output id="value" aria-live="polite">{value}</output>
  </>
}
