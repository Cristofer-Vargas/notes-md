import React from 'react'
import { Check, Sparkles, Type } from 'lucide-react'
import { DEFAULT_EDITOR_FONT, DEFAULT_SETTINGS, getEditorFontStack } from '../../services/settingsManager'
import type { AppSettings, EditorFontWeightPreset } from '../../types/app'
import { cn } from '../../utils/cn'
import { Switch } from '../ui'
import { SelectionButton } from '../ui/SelectionButton'
import { SettingRangeRow } from '../ui/SettingRangeRow'
import { SystemFontSelect } from './SystemFontSelect'

const WEIGHTS: { value: EditorFontWeightPreset; label: string }[] = [
  { value: '200', label: 'Extra fina' },
  { value: '300', label: 'Fina' },
  { value: '400', label: 'Regular' },
  { value: '500', label: 'Média' }
]

const SIZE_SETTINGS = [
  { key: 'baseFontSize', label: 'Tamanho base da fonte', min: 13, max: 22, step: 1, unit: ' px' },
  { key: 'lineHeight', label: 'Espaçamento entre linhas', min: 1.4, max: 2.1, step: 0.1, decimals: 1 },
  { key: 'paragraphSpacing', label: 'Espaçamento entre parágrafos', min: 0, max: 1.5, step: 0.05, decimals: 2, unit: ' em' },
  { key: 'letterSpacing', label: 'Espaçamento entre letras', min: -0.05, max: 0.15, step: 0.01, decimals: 2, unit: ' em' },
  { key: 'wordSpacing', label: 'Espaçamento entre palavras', min: 0, max: 0.3, step: 0.01, decimals: 2, unit: ' em' }
] as const

interface EditorSettingsSectionProps {
  settings: AppSettings
  onUpdateSettings: (partial: Partial<AppSettings>) => void
}

export function EditorSettingsSection({ settings, onUpdateSettings }: EditorSettingsSectionProps): React.ReactElement {
  const currentWeight = settings.editorFontWeight || DEFAULT_SETTINGS.editorFontWeight
  const usesDefaultFont = !settings.customFontFamily

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      <section aria-label="Fonte do editor" className="space-y-2.5">
        <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-content-muted">
          <Type className="h-3.5 w-3.5 text-accent" />
          Fonte do editor
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1.5">
            <p className="text-xs text-content-muted">Fonte padrão</p>
            <SelectionButton
              aria-pressed={usesDefaultFont}
              onClick={() => onUpdateSettings({ customFontFamily: '' })}
              className={cn(
                'flex h-8 w-full items-center justify-between gap-2 border px-2.5 text-xs',
                usesDefaultFont
                  ? 'border-accent/50 bg-accent-soft text-accent'
                  : 'border-surface-border bg-surface-secondary text-content-primary hover:bg-surface-tertiary'
              )}
            >
              <span style={{ fontFamily: getEditorFontStack({ customFontFamily: '' }) }}>{DEFAULT_EDITOR_FONT}</span>
              {usesDefaultFont && <Check className="h-3.5 w-3.5 shrink-0" />}
            </SelectionButton>
          </div>
          <div className="min-w-0 space-y-1.5">
            <p className="text-xs text-content-muted">Fontes do sistema</p>
            <SystemFontSelect value={settings.customFontFamily} onChange={(customFontFamily) => onUpdateSettings({ customFontFamily })} />
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-2 border-y border-surface-border py-2.5">
        <h3 className="text-xs font-semibold text-content-primary">Espessura do texto</h3>
        <div role="group" aria-label="Espessura do texto" className="flex flex-wrap gap-1">
          {WEIGHTS.map(({ value, label }) => (
            <SelectionButton
              key={value}
              aria-pressed={currentWeight === value}
              aria-label={`${label} (${value})`}
              title={value === DEFAULT_SETTINGS.editorFontWeight ? `${label} (${value}) · Padrão` : `${label} (${value})`}
              style={{ fontWeight: Number(value) }}
              onClick={() => onUpdateSettings({ editorFontWeight: value })}
              className={cn(
                'h-7 min-w-9 border px-2 text-xs tabular-nums',
                currentWeight === value
                  ? 'border-accent/50 bg-accent-soft text-accent'
                  : 'border-surface-border bg-surface-secondary text-content-secondary hover:bg-surface-tertiary'
              )}
            >
              {value}
            </SelectionButton>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-content-muted">Tamanho e espaçamento</h3>
        <div className="border-y border-surface-border">
          {SIZE_SETTINGS.map(({ key, ...row }) => (
            <SettingRangeRow
              key={key}
              {...row}
              value={settings[key]}
              defaultValue={DEFAULT_SETTINGS[key]}
              onChange={(value) => onUpdateSettings({ [key]: value })}
            />
          ))}
        </div>
      </section>

      <section className="flex items-center justify-between gap-4 border-b border-surface-border py-2">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-content-primary">Destaque visual dos títulos</p>
          <p className="text-[11px] text-content-muted">Mostra os marcadores por nível e o sublinhado dos títulos principais.</p>
        </div>
        <Switch
          checked={settings.headingHighlightEnabled}
          onCheckedChange={(checked) => onUpdateSettings({ headingHighlightEnabled: checked })}
          label="Ativar destaque visual dos títulos"
        />
      </section>

      <section className="space-y-2">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-content-muted">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          Prévia
        </h3>
        <div
          className="rounded-sm border border-surface-border bg-surface-secondary p-3 text-content-primary"
          style={{
            fontFamily: getEditorFontStack(settings),
            fontSize: `${settings.baseFontSize}px`,
            lineHeight: settings.lineHeight,
            fontWeight: Number(currentWeight),
            letterSpacing: `${settings.letterSpacing}em`,
            wordSpacing: `${settings.wordSpacing}em`
          }}
        >
          <p>Este é um parágrafo de exemplo com <strong>palavras em negrito</strong> e termos em <em className="italic text-[var(--note-italic-color)]">itálico</em>.</p>
          <p style={{ marginTop: `${settings.paragraphSpacing}em` }}>Um segundo parágrafo mostra a distância entre os textos.</p>
        </div>
      </section>
    </div>
  )
}
