import { describe, expect, it } from 'vitest'
import MarkdownIt from 'markdown-it'
import { setupInlineIconMarkdownParser } from '../InlineIconExtension'
import { parseInlineIconShortcode, serializeInlineIconShortcode } from '../inlineIconShortcode'

describe('inline icon shortcodes', () => {
  it('serializes and parses short icon names and colors', () => {
    expect(serializeInlineIconShortcode('google-play')).toBe(':google-play:')
    const shortcode = serializeInlineIconShortcode('github', '#7c3aed')
    expect(shortcode).toBe(':github:{color="#7c3aed"}')
    expect(parseInlineIconShortcode(shortcode)).toEqual({ family: 'font-awesome', name: 'github', color: '#7c3aed', length: shortcode.length })
  })

  it('does not parse the previous format or unsafe input', () => {
    expect(parseInlineIconShortcode(':icon[font-awesome/google-play]')).toBeNull()
    expect(parseInlineIconShortcode(':<script>:')).toBeNull()
  })

  it('renders known icons, preserves unknown names and leaves code spans untouched', () => {
    const markdown = MarkdownIt({ html: true })
    setupInlineIconMarkdownParser(markdown)
    setupInlineIconMarkdownParser(markdown)
    const rendered = markdown.render('before :house: :not-a-real-icon-xyz: `:house:` :icon[font-awesome/house]')
    expect(rendered).toContain('<span data-notes-md-icon="true" data-icon-family="font-awesome" data-icon-name="house"></span>')
    expect(rendered).toContain(':not-a-real-icon-xyz:')
    expect(rendered).toContain('<code>:house:</code>')
    expect(rendered).toContain(':icon[font-awesome/house]')
    expect(rendered.match(/data-notes-md-icon/g)).toHaveLength(1)
  })
})
