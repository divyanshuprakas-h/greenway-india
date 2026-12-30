import en from './en.js'
import hi from './hi.js'
import kn from './kn.js'

export const locales = { en, hi, kn }
export const names = { en:'English', hi:'हिन्दी', kn:'ಕನ್ನಡ' }

export function preferred(tags) {
  return tags.map(tag => tag.split('-')[0]).find(code => Object.hasOwn(locales, code)) ?? 'en'
}
