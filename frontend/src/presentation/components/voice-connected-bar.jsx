import { Headphones, MicOff, Volume2 } from 'lucide-react'

function VoiceConnectedBar({ channelName, serverName, isMuted, isDeafened }) {
  return (
    <div className="border-t border-teal-400/15 bg-[#020617] px-3 py-2 transition hover:bg-[#57f287]/5">
      <div className="flex items-center gap-2">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#57f287] opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-[#57f287]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="gamer-chip text-[10px] text-[#57f287]">Voz conectada · tocar para volver</p>
          <p className="truncate text-sm font-semibold text-slate-100">
            {channelName}
            <span className="font-normal text-slate-400"> / {serverName}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {isMuted ? <MicOff size={14} className="text-red-400" /> : null}
          {isDeafened ? <Headphones size={14} className="text-red-400" /> : null}
          <Volume2 size={16} className="text-[#57f287]" />
        </div>
      </div>
    </div>
  )
}

export default VoiceConnectedBar
