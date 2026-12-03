import type { Layout, Style } from '@getcortexlabs/nitroui-vue'

export const finishes = ['Gradient', 'Solid', 'Clear'] as const
export type Finish = typeof finishes[number]

export function cardLayout(compact: boolean): Layout {
  return {
    width: compact ? '68%' : '100%', maxWidth: 380, minHeight: 140, padding: 16,
    paddingTop: 28, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center',
    columnGap: 8, rowGap: 6, borderWidth: 1,
  }
}

export function cardStyle(finish: Finish): Style {
  const style: Style = { cornerRadius: 16, borderColor: '#a45c31' }
  if (finish === 'Gradient') {
    style.background = { type: 'linear-gradient', colors: ['#ffc36b', '#f69668', '#efae95'],
      locations: [0, 0.56, 1], start: { x: 0, y: 0 }, end: { x: 1, y: 1 } }
    style.boxShadow = [{ offsetX: 0, offsetY: 4, blurRadius: 8, color: '#69321333' }]
  } else if (finish === 'Solid') style.background = '#ffd49a'
  return style
}
