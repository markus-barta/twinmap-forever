import { mount } from 'svelte'
import { hear } from './web' // first: outside the app's own window it stands in for the preload script
import './ui.css'
import App from './App.svelte'
import { langTag, setLang, setMetres } from '../../shared/i18n'
import { showLook } from './themes'
import Kit from './Kit.svelte'
import Update from './Update.svelte'
import { tellErrors } from './errors'

tellErrors()

// Every text in the language of the app, and the theme (M29), asked together before anything is drawn (shared/i18n,
// shared/themes): one wait only, since what the app tells as the page loads (the sheets) reaches only a page mounted by
// then. The update window opens before the app answers this: English and the default then.
const [lang, look] = await Promise.all([window.twinmap.lang().catch(() => 'enUS'), window.twinmap.look().catch(() => null)])
setLang(lang)
showLook(look)
// Distances in metres, where the language may show them: this window's choice, as the side of the map.
setMetres(localStorage.getItem('distances') === 'metres')
// The page says its language: the fonts and the line breaks of its script go by it (ui.css).
document.documentElement.lang = langTag()

// #kit shows the trial page of the basic controls instead of the app.
const kit = location.hash === '#kit'
// #update is the small window shown while a newer version of the app comes down.
mount(kit ? Kit : location.hash === '#update' ? Update : App, { target: document.getElementById('app')! })
hear()
// The window is see-through until its page says it is drawn: the app says so from its opening screen.
if (kit) window.twinmap.drawn()
