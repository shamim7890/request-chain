'use client'

import { UserProfile } from '@clerk/nextjs'

export default function ProfileManager() {
  return (
    <UserProfile
      routing="hash"
      appearance={{
        variables: {
          colorPrimary: '#4fd1c5',
          colorBackground: '#10282f',
          colorForeground: '#e6f1f2',
          colorMutedForeground: '#7fa8ab',
          colorInput: '#0d2027',
          colorInputForeground: '#e6f1f2',
          colorDanger: '#fb7185',
          colorSuccess: '#4fd1c5',
          borderRadius: '0.5rem',
          fontFamily: 'inherit',
        },
        elements: {
          rootBox: 'w-full',
          card: 'bg-[#10282f] border border-[#1d3a40] shadow-none',
          navbar: 'bg-[#0d2027] border-r border-[#1d3a40]',
          navbarButton: 'text-[#7fa8ab] hover:text-[#e6f1f2]',
          navbarButtonIcon: 'text-[#7fa8ab]',
          headerTitle: 'text-[#e6f1f2]',
          headerSubtitle: 'text-[#7fa8ab]',
          profileSectionTitleText: 'text-[#e6f1f2]',
          profileSectionContent: 'text-[#a8c5c8]',
          formButtonPrimary:
            'bg-[#4fd1c5]/20 border border-[#4fd1c5]/30 text-[#4fd1c5] hover:bg-[#4fd1c5]/30 font-mono normal-case',
          formFieldLabel: 'text-[#a8c5c8]',
          dividerLine: 'bg-[#1d3a40]',
          badge: 'bg-[#4fd1c5]/20 text-[#4fd1c5] border border-[#4fd1c5]/30',
          avatarBox: 'border border-[#1d3a40]',
        },
      }}
    />
  )
}