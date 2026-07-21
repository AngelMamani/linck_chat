import { formatTime } from "../utils/datetime.js";

function MessageBubble({ author, content, createdAt, isMine }) {
  return (
    <article
      className={`flex gap-3 rounded-xl px-2 py-1 transition hover:bg-white/[0.03] sm:px-3 ${
        isMine ? '' : ''
      }`}
    >
      <div className="min-w-0 flex-1">
        {author ? (
          <div className="mb-0.5 flex min-w-0 flex-wrap items-baseline gap-x-2">
            <strong className={`truncate text-sm font-bold ${isMine ? 'text-[#57f287]' : 'text-white'}`}>
              {author}
            </strong>
            <time className="text-[11px] text-slate-500">{formatTime(createdAt)}</time>
          </div>
        ) : null}

        <p className="break-words text-[15px] leading-6 text-slate-200">{content}</p>

        {!author ? (
          <time className="mt-1 block text-[11px] text-slate-500">{formatTime(createdAt)}</time>
        ) : null}
      </div>
    </article>
  )
}

export default MessageBubble
