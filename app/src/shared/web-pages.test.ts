import { expect, test } from 'vitest'
import { kindOf, nameFor, onTheWeb, typedUrl, webKeptOf, webUrl } from './web-pages'

test('only the web and files on the PC open in the Web panel', () => {
  expect(webUrl('https://www.wowhead.com/forever/quest=783')).toBe('https://www.wowhead.com/forever/quest=783')
  expect(webUrl('http://localhost:8080/notes')).toBe('http://localhost:8080/notes')
  expect(webUrl('file:///D:/Guild/warrior.html')).toBe('file:///D:/Guild/warrior.html')
  for (const bad of ['javascript:alert(1)', 'twinmap://tiles/x.png', 'data:text/html,hi', 'chrome://gpu', 'devtools://x', 'https://', '', 42, null]) expect(webUrl(bad), String(bad)).toBeNull()
})

test('what the player types becomes an address: a site is https, a path of Windows is a file, a word is nothing', () => {
  expect(typedUrl('wowhead.com/forever')).toBe('https://wowhead.com/forever')
  expect(typedUrl('  https://example.org/a b ')).toBe('https://example.org/a%20b')
  expect(typedUrl('D:\\Guild\\Priest sheet.pdf')).toBe('file:///D:/Guild/Priest%20sheet.pdf')
  expect(typedUrl('localhost:3000/raid')).toBe('https://localhost:3000/raid')
  expect(typedUrl('molten core')).toBeNull()
  expect(typedUrl('javascript:alert(1)')).toBeNull()
  expect(typedUrl('')).toBeNull()
})

test('a page saved says what it is and has a name', () => {
  expect(kindOf('file:///D:/Guild/sheet.PDF')).toEqual({ kind: 'pdf' })
  expect(kindOf('file:///D:/Guild/warrior.html')).toEqual({ kind: 'page' })
  expect(kindOf('https://www.wowhead.com/forever')).toEqual({ kind: 'web', host: 'wowhead.com' })
  expect(nameFor('https://www.wowhead.com/forever', ' WoW Forever News ')).toBe('WoW Forever News')
  expect(nameFor('file:///D:/Guild/Priest%20sheet.pdf')).toBe('Priest sheet.pdf')
  expect(nameFor('https://www.wowhead.com/forever')).toBe('wowhead.com')
})

test('what was kept is read back without what the panel may not open, and the phone sees only the web', () => {
  const kept = webKeptOf({
    pages: [
      { name: ' Warrior ', url: 'file:///D:/Guild/warrior.html' },
      { name: 'Bad', url: 'javascript:alert(1)' },
      { name: 'Again', url: 'file:///D:/Guild/warrior.html' },
      { name: '', url: 'https://example.org/' },
      { name: 'Wowhead', url: 'https://www.wowhead.com/forever' },
      'nonsense',
    ],
    last: 'chrome://settings',
  })
  expect(kept).toEqual({ pages: [{ name: 'Warrior', url: 'file:///D:/Guild/warrior.html' }, { name: 'Wowhead', url: 'https://www.wowhead.com/forever' }] })
  expect(webKeptOf({ pages: [], last: 'https://example.org/' })).toEqual({ pages: [], last: 'https://example.org/' })
  expect(webKeptOf({ pages: 'x' })).toBeUndefined()
  expect(webKeptOf(null)).toBeUndefined()
  expect(onTheWeb(kept!.pages)).toEqual([{ name: 'Wowhead', url: 'https://www.wowhead.com/forever' }])
})

test('the tabs of the Web panel come back with the one in front, without an address it may not open, eight at most (M28-F6)', () => {
  const tabs = ['file:///D:/Guild/warrior.html', 'javascript:alert(1)', 'https://www.wowhead.com/forever/quest=783']
  expect(webKeptOf({ pages: [], tabs, active: 1 })).toEqual({ pages: [], tabs: ['file:///D:/Guild/warrior.html', 'https://www.wowhead.com/forever/quest=783'], active: 1 })
  expect(webKeptOf({ tabs, active: 9 })!.active).toBe(0)
  expect(webKeptOf({ tabs: Array(12).fill('https://example.org/') })!.tabs).toHaveLength(8)
  expect(webKeptOf({ tabs: ['chrome://gpu'] })).toBeUndefined()
})
