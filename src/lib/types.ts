export type Brush = "both" | "lunch" | "dinner" | "busy";
export type DayMark = Brush;

export type Participant = {
  id: string;
  name: string;
  days: Record<string, DayMark>; // "2026-12-05" -> mark
  updatedAt: string;
};

export type MeetEvent = {
  id: string;
  title: string;
  description: string;
  emoji: string;
  start: string; // yyyy-MM-dd
  end: string; // yyyy-MM-dd
  createdAt: string;
  participants: Participant[];
};
