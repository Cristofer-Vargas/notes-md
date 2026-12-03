import React, { useId } from 'react'
import { RotateCcw } from 'lucide-react'
import { IconButton } from './IconButton'
import { RangeInput } from './RangeInput'

interface SettingRangeRowProps {
  label: string
  value: number
  defaultValue: number
  min: number
  max: number
  step: number
  decimals?: number
  unit?: string
  onChange: (value: number) => void
}

export function SettingRangeRow({
  label,
  value,
  defaultValue,
  min,
  max,
  step,
  decimals = 0,
  unit = '',
  onChange
}: SettingRangeRowProps): React.ReactElement {
  const id = useId()
  const format = (number: number): string => `${number.toFixed(decimals)}${unit}`

  return (
    <div className="grid min-h-10 grid-cols-[minmax(0,1fr)_minmax(3.5rem,1fr)_3.5rem_auto] items-center gap-x-2 border-b border-surface-border px-1 py-1.5 last:border-b-0 sm:gap-x-3">
      <label htmlFor={id} className="text-xs font-medium text-content-primary">{label}</label>
      <RangeInput
        id={id}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <output htmlFor={id} className="text-right text-xs tabular-nums text-content-secondary">{format(value)}</output>
      <IconButton
        size="xs"
        tooltip={`Redefinir ${label.toLocaleLowerCase()} para ${format(defaultValue)}`}
        icon={<RotateCcw className="h-3.5 w-3.5" />}
        aria-disabled={value === defaultValue}
        className="aria-disabled:text-content-muted/60 aria-disabled:hover:bg-transparent"
        onClick={() => { if (value !== defaultValue) onChange(defaultValue) }}
      />
    </div>
  )
}
