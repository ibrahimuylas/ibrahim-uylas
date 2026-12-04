import React, { useEffect, useRef, useState } from 'react'
import { keyframes } from '@emotion/react'
import { FiX } from 'react-icons/fi'
import { Box } from 'theme-ui'

const displayTime = 8000
const motion = '@media (prefers-reduced-motion: no-preference)'
const aboveScreen = 'translateY(calc(-100% - var(--notice-top)))'
const enter = keyframes({
  from: {
    opacity: 0,
    transform: aboveScreen
  },
  to: { opacity: 1, transform: 'translateY(0)' }
})

const mobileSlide = keyframes({
  from: { transform: aboveScreen },
  to: { transform: 'translateY(0)' }
})

export function NotificationStack({ children }) {
  return (
    <Box
      aria-live='polite'
      sx={{
        '--notice-top': 'calc(env(safe-area-inset-top, 0px) + 8px)',
        position: 'fixed',
        top: 'var(--notice-top)',
        left: 'calc(env(safe-area-inset-left, 0px) + 8px)',
        right: 'calc(env(safe-area-inset-right, 0px) + 8px)',
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column-reverse',
        alignItems: 'center',
        pointerEvents: 'none'
      }}
    >
      {children}
    </Box>
  )
}

// Collapse the row as its card fades so following notices move up smoothly.
const row = {
  display: 'grid',
  gridTemplateRows: '0fr',
  maxWidth: '100%',
  '&[data-open="true"]': {
    gridTemplateRows: '1fr',
    '@starting-style': { gridTemplateRows: '0fr' }
  },
  [motion]: { transition: 'grid-template-rows 220ms ease' }
}

const card = {
  mb: '6px',
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  paddingInlineStart: 1,
  bg: 'omegaDarker',
  color: 'omegaLighter',
  border: '1px solid',
  borderColor: 'omegaDark',
  borderRadius: '1.25rem',
  boxShadow:
    '0 4px 16px rgba(15, 23, 42, .18), 0 1px 3px rgba(15, 23, 42, .10)',
  visibility: 'hidden',
  opacity: 0,
  transform: 'translateY(-8px)',
  pointerEvents: 'none',
  [motion]: {
    transition:
      'opacity 190ms ease, transform 190ms ease, visibility 0s linear 190ms'
  },
  '&[data-open="true"]': {
    visibility: 'visible',
    opacity: 1,
    pointerEvents: 'auto',
    transform: 'translateY(0)',
    [motion]: {
      animation: `${enter} 260ms cubic-bezier(.2,.8,.2,1)`,
      '@media (max-width: 767px)': {
        transition: 'none',
        animation: `${mobileSlide} 480ms cubic-bezier(.42,0,.3,1) 160ms backwards`
      }
    }
  },
  'a, button': {
    borderRadius: '0.75rem',
    touchAction: 'manipulation',
    '&:focus-visible': { outline: '2px solid currentColor', outlineOffset: -2 },
    '@media (hover: hover) and (pointer: fine)': {
      '&:hover': { bg: 'color-mix(in srgb, currentColor 10%, transparent)' }
    }
  }
}

export function Notification({
  as = 'section',
  label,
  open,
  onDismiss,
  dismissLabel,
  dismissLang,
  children
}) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const remaining = useRef(displayTime)
  const paused = hovered || focused

  useEffect(() => {
    if (!open) {
      remaining.current = displayTime
      return
    }
    if (paused) return

    let timer
    let started
    const stop = () => {
      if (started === undefined) return
      clearTimeout(timer)
      remaining.current = Math.max(
        0,
        remaining.current - (performance.now() - started)
      )
      started = undefined
    }
    const update = () => {
      stop()
      if (document.hidden) return
      started = performance.now()
      timer = window.setTimeout(onDismiss, remaining.current)
    }
    update()
    document.addEventListener('visibilitychange', update)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', update)
    }
  }, [open, paused, onDismiss])

  return (
    <Box sx={row} data-open={open} inert={open ? undefined : ''}>
      <Box sx={{ minHeight: 0 }}>
        <Box
          as={as}
          aria-label={label}
          data-open={open}
          sx={card}
          onPointerEnter={event =>
            setHovered(
              event.pointerType === 'mouse' || event.pointerType === 'pen'
            )
          }
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setFocused(false)
          }}
        >
          {children}
          <Box
            as='button'
            type='button'
            lang={dismissLang}
            aria-label={dismissLabel}
            onClick={onDismiss}
            sx={{
              display: 'grid',
              placeItems: 'center',
              flex: 'none',
              width: 44,
              height: 44,
              p: 0,
              border: 0,
              bg: 'transparent',
              color: 'inherit',
              cursor: 'pointer'
            }}
          >
            <FiX size={16} aria-hidden='true' focusable='false' />
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
