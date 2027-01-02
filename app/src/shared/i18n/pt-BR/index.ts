// O português do Brasil de Twinmap: the notes on every key are in en/, the rules and the glossary in the design notes (l10n.md).
import app from './app'
import map from './map'
import items from './items'
import auction from './auction'
import settings from './settings'

export default {
  common: {
    close: 'Fechar',
  },
  units: {
    yards: '{n} m',
    metres: '{n} m',
  },
  news: {
    title: 'Novidades do Twinmap',
    updatedFrom: 'Atualizado a partir da versão {version}.',
    again: 'Para ver de novo: {settings}, {button}.',
    button: 'Novidades',
    changed: 'Mudanças',
    fixed: 'Correções',
    done: 'Entendi',
    goTo: 'Abrir {name}',
  },

  participate: {
    title: 'Ajude a melhorar o Twinmap',
    what: 'O Twinmap pode aprender com o que você vê no jogo. Se você compartilhar, ele envia o que ajuda a localizar melhor você dentro das masmorras e a completar o que falta no mapa: o minimapa dentro das masmorras, onde morrem os chefes e as criaturas raras, as portas das masmorras, o que os instrutores ensinam, as criaturas, objetos e missões que o Questie não conhece e os erros do próprio Twinmap.',
    anonymous: 'Nada disso diz quem você é: nem nome, nem personagem, nem conta.',
    later: 'Você pode mudar de ideia quando quiser em Opções.',
    full: 'Tudo o que é enviado',
    yes: 'Sim, compartilhar',
    no: 'Não, obrigado',
  },
  language: {
    step: 'Idioma',
    title: 'Escolha seu idioma',
    intro: 'O idioma do Twinmap. Os nomes que vêm do jogo (zonas, PNJs, itens) continuam no idioma do seu jogo.',
    game: 'o idioma do seu jogo',
    later: 'Você pode mudar quando quiser em Opções.',
    newTitle: 'Agora o Twinmap fala o seu idioma',
    newIntro: 'Escolha o idioma do Twinmap. Sem uma escolha, ele continua em inglês.',
    done: 'Ok',
    label: 'Idioma do Twinmap',
    hint: 'Muda na hora. Os nomes que vêm do jogo continuam no idioma do jogo.',
  },
  app,
  map,
  items,
  auction,
  settings,
}
