import { SpeakerChip } from "@/components/SpeakerChip";
import type { ParticipantInfo } from "@/lib/protocol";

export function ParticipantList({
  participants,
  selfId,
}: {
  participants: ParticipantInfo[];
  selfId?: string | null;
}) {
  if (participants.length === 0) return null;
  return (
    <ul aria-label="Participants" className="flex flex-wrap gap-2">
      {participants.map((p) => (
        <li
          key={p.participant_id}
          className="flex items-center gap-2 rounded-full border border-line bg-page py-1 pl-1 pr-3 text-base"
        >
          <SpeakerChip name={p.name} own={p.participant_id === selfId} />
          <span>
            {p.name}
            {p.participant_id === selfId ? " (you)" : ""}
          </span>
          <span className="text-sm font-bold text-muted">{p.language.toUpperCase()}</span>
        </li>
      ))}
    </ul>
  );
}
