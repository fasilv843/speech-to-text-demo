// "Speak" in Hindi and English: the app's point is mixing languages as you talk.
const SPEAK_IN_SCRIPTS = [
  { text: 'बोलिए', lang: 'hi' },
  { text: 'Speak', lang: 'en' },
]

// Shown for a new chat before anything is sent.
export function EmptyConversation() {
  return (
    <div className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-12">
      <div className="mx-auto w-full max-w-2xl">
        <h2 className="flex flex-col font-wide text-4xl leading-[1.15] font-semibold tracking-tight text-fg sm:text-6xl">
          {SPEAK_IN_SCRIPTS.map(({ text, lang }) => (
            <span key={lang} lang={lang}>
              {text}
            </span>
          ))}
        </h2>
        <p className="mt-6 max-w-md text-base leading-relaxed text-fg-muted">
          Tap the mic and talk in any language, or mix a few. Your words appear as you speak, and you can edit
          them before sending.
        </p>
      </div>
    </div>
  )
}
