/* Core links and article text are available before enhancement. */
(() => {
  const heading = document.querySelector("h1[data-wrap-before]")
  if (heading) {
    const title = heading.textContent
    const boundary = title.indexOf(heading.dataset.wrapBefore)
    if (boundary > 0) {
      const lead = document.createElement("span")
      const rest = document.createElement("span")
      lead.className = rest.className = "heading-phrase"
      lead.textContent = title.slice(0, boundary).trimEnd()
      rest.textContent = title.slice(boundary)
      const separator = title[boundary - 1] === " " ? " " : document.createElement("wbr")
      heading.replaceChildren(lead, separator, rest)
    }
  }
  const header = document.querySelector(".journal-header")
  if (header) {
    const button = header.querySelector(".menu-toggle")
    const nav = header.querySelector("nav")
    const compact = matchMedia("(max-width: 760px)")
    const openLabel = button.getAttribute("aria-label")
    const outside = Array.from(document.body.children).filter(node => node !== header && node.matches("main, footer, .skip-link"))
    let open = false

    function setMenu(next, restoreFocus = false) {
      if (next === open) return
      open = next
      document.documentElement.classList.toggle("menu-open", open)
      button.setAttribute("aria-expanded", String(open))
      button.setAttribute("aria-label", open ? button.dataset.closeLabel : openLabel)
      for (const node of outside) node.inert = open
      if (restoreFocus) button.focus({ preventScroll: true })
    }

    header.classList.add("menu-ready")
    button.hidden = false
    button.addEventListener("click", () => setMenu(!open))
    header.addEventListener("keydown", event => {
      if (!open) return
      if (event.key === "Escape") {
        event.preventDefault()
        setMenu(false, true)
      }
      if (event.key !== "Tab") return
      const first = header.querySelector("a")
      const last = nav.lastElementChild
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    })
    header.addEventListener("click", event => {
      const link = event.target.closest("a")
      if (!link || !open) return
      setMenu(false)
      if (link.origin === location.origin && link.pathname === location.pathname && link.hash) {
        const target = document.getElementById(link.hash.slice(1))
        if (target) {
          target.setAttribute("tabindex", "-1")
          target.focus({ preventScroll: true })
        }
      }
    })
    compact.addEventListener("change", () => {
      if (!compact.matches && open) {
        setMenu(false)
        header.querySelector("a").focus({ preventScroll: true })
      }
    })
    window.addEventListener("pagehide", () => setMenu(false))
  }

  const chapters = Array.from(document.querySelectorAll(".note-toc a[href^='#']"), link => ({
    link, section: document.getElementById(link.hash.slice(1)),
  })).filter(chapter => chapter.section)
  if (chapters.length) {
    let frame = 0
    let current
    function markChapter() {
      frame = 0
      const readingLine = Math.max(112, innerHeight * .25)
      let next
      for (const { link, section } of chapters) {
        if (section.getBoundingClientRect().top > readingLine) break
        next = link
      }
      if (current === next) return
      current?.removeAttribute("aria-current")
      next?.setAttribute("aria-current", "location")
      current = next
    }
    function scheduleChapter() {
      if (!frame) frame = requestAnimationFrame(markChapter)
    }
    window.addEventListener("scroll", scheduleChapter, { passive: true })
    window.addEventListener("resize", scheduleChapter)
    window.addEventListener("pageshow", scheduleChapter)
    document.fonts.ready.then(scheduleChapter)
  }

  if (!("IntersectionObserver" in window)) return
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.remove("reveal-pending")
      observer.unobserve(entry.target)
    }
  })
  for (const section of document.querySelectorAll("[data-reveal]")) {
    if (section.getBoundingClientRect().top < window.innerHeight) continue
    section.classList.add("reveal-pending")
    observer.observe(section)
  }

  const quote = document.querySelector("[data-tagline]")
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  if (!quote || reduced.matches || !Intl.Segmenter) return
  const language = document.documentElement.lang
  const segmenter = new Intl.Segmenter(language, { granularity: "word" })
  const lines = Array.from(quote.querySelectorAll(".quote-line"))
  const accessibleText = document.createElement("span")
  accessibleText.className = "visually-hidden"
  accessibleText.textContent = lines.map(line => line.textContent.trim()).join(language.startsWith("zh") ? "" : " ")
  quote.prepend(accessibleText)

  const words = []
  for (const line of lines) {
    const fragment = document.createDocumentFragment()
    let lastWord
    for (const { segment, isWordLike } of segmenter.segment(line.textContent)) {
      if (isWordLike) {
        lastWord = document.createElement("span")
        lastWord.className = "quote-word"
        lastWord.textContent = segment
        words.push(lastWord)
        fragment.append(lastWord)
      } else if (lastWord && segment.trim()) {
        lastWord.append(segment)
      } else {
        fragment.append(segment)
      }
    }
    line.setAttribute("aria-hidden", "true")
    line.replaceChildren(fragment)
  }
  quote.classList.add("tagline-active")
  let read = 0
  let frame = 0

  function finishQuote() {
    quote.classList.remove("tagline-active")
    inView.disconnect()
    window.removeEventListener("scroll", schedule)
    window.removeEventListener("resize", schedule)
    reduced.removeEventListener("change", onPreference)
    cancelAnimationFrame(frame)
  }
  function updateWords() {
    frame = 0
    const top = quote.getBoundingClientRect().top
    const distance = Math.min(innerHeight * .55, quote.offsetHeight + innerHeight * .25)
    const progress = Math.min(1, Math.max(0, (innerHeight * .88 - top) / distance))
    const count = Math.ceil(progress * words.length)
    while (read < count) words[read++].classList.add("read")
    if (read === words.length) finishQuote()
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(updateWords)
  }
  function onPreference() {
    if (reduced.matches) finishQuote()
  }
  const inView = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      window.addEventListener("scroll", schedule, { passive: true })
      window.addEventListener("resize", schedule)
      schedule()
    } else {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      if (entries[0].boundingClientRect.bottom <= 0) finishQuote()
    }
  })
  reduced.addEventListener("change", onPreference)
  inView.observe(quote)
})()
