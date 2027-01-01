"use client"

import { useEffect, useRef } from "react"

const thisYear = () => new Date().getFullYear()

/**
 * The year in the footer's © line. Most pages are saved when the site is built, so after New Year
 * the saved year is not the visitor's: React then reported an error (#418) and drew the page again
 * (01/01/2027). Here the saved year may differ, and is put right once the page is open. The same
 * component as in the MYDV DMS.
 */
export default function CurrentYear() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.textContent = String(thisYear())
  }, [])
  return (
    <span ref={ref} suppressHydrationWarning>
      {thisYear()}
    </span>
  )
}
