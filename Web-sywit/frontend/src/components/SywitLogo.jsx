import React from 'react'

export default function SywitLogo({ size = 38 }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] flex items-center justify-center shadow-blueBtn shrink-0"
    >
      <svg
        width={size * 0.62}
        height={size * 0.62}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M17.2 6.8C16.1 5.6 14.3 5 12.1 5C8.9 5 6.8 6.5 6.8 8.7C6.8 11.2 9.4 11.8 12.2 12.3C15.1 12.8 17.5 13.6 17.5 16.1C17.5 18.4 15.2 20 11.9 20C9.5 20 7.5 19.2 6.3 17.7"
          stroke="white"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M14.5 9.2C13.6 8.4 12.2 8 10.9 8"
          stroke="#BFDBFE"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}
