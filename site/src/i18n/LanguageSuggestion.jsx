import React, { useCallback, useEffect, useState } from 'react'
import { FiArrowRight, FiGlobe } from 'react-icons/fi'
import { Box } from 'theme-ui'
import { Notification } from '../components/Notifications'
import { copy } from './copy'
import {
  getLanguageLinks,
  getLanguageSuggestion,
  readPreference,
  rememberPreference
} from './language'

export default function LanguageSuggestion({ pathname = '/', language }) {
  const [suggestion, setSuggestion] = useState(null)
  const [dismissed, setDismissed] = useState(null)
  const links = getLanguageLinks(pathname)
  const alternate = language === 'tr' ? 'en' : 'tr'
  const labels = copy[alternate]
  const dismissedKey = `dismissed-language-suggestion-${alternate}`
  const open = suggestion === alternate && dismissed !== alternate

  useEffect(() => {
    const update = () => {
      try {
        setDismissed(window.sessionStorage.getItem(dismissedKey))
      } catch {
        // Keep the in-memory dismissal when storage is unavailable.
      }
      setSuggestion(
        getLanguageSuggestion(
          pathname,
          readPreference(),
          window.navigator.languages ||
            [window.navigator.language].filter(Boolean)
        )
      )
    }
    update()
    window.addEventListener('pageshow', update)
    window.addEventListener('storage', update)
    window.addEventListener('languagechange', update)
    return () => {
      window.removeEventListener('pageshow', update)
      window.removeEventListener('storage', update)
      window.removeEventListener('languagechange', update)
    }
  }, [pathname, dismissedKey])

  const dismiss = useCallback(() => {
    setDismissed(alternate)
    try {
      window.sessionStorage.setItem(dismissedKey, alternate)
    } catch {
      // The close button still works for this page.
    }
  }, [alternate, dismissedKey])

  if (!links) return null

  return (
    <Notification
      as='nav'
      label={copy[language].suggestedLanguage}
      open={open}
      onDismiss={dismiss}
      dismissLabel={labels.dismissLanguage}
      dismissLang={alternate}
    >
      <Box
        as='a'
        href={links[alternate]}
        hrefLang={alternate}
        lang={alternate}
        data-language-suggestion='true'
        onClick={event => {
          rememberPreference(alternate)
          // Load the destination document and its language-specific search index.
          event.stopPropagation()
        }}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          minHeight: 44,
          minWidth: 0,
          pl: 1,
          pr: 2,
          fontSize: 1,
          fontWeight: 'bold',
          lineHeight: 1.3,
          color: 'inherit',
          textDecoration: 'none',
          '&:visited': { color: 'inherit' }
        }}
      >
        <Box
          as='span'
          aria-hidden='true'
          sx={{
            display: 'grid',
            placeItems: 'center',
            flex: 'none',
            width: 24,
            height: 24,
            borderRadius: 'full',
            bg: 'alphaLighter',
            color: 'alphaDarker'
          }}
        >
          <FiGlobe size={15} focusable='false' />
        </Box>
        {labels.readInLanguage}
        <FiArrowRight
          aria-hidden='true'
          focusable='false'
          size={14}
          style={{ flexShrink: 0 }}
        />
      </Box>
    </Notification>
  )
}
